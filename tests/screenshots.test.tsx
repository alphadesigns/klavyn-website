import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AppFigure, AppShot } from "@/components/AppShot";
import { allShown, fingerprintShot, heroShots, POSTER_AT, sharingShots, tourDesktop, tourPhones } from "@/content/screenshots";

const PUBLIC_DIR = path.join(__dirname, "..", "public");

describe("screenshots", () => {
  it("points every entry at a file that exists", () => {
    for (const shot of allShown) {
      expect(existsSync(path.join(PUBLIC_DIR, shot.src)), shot.src).toBe(true);
    }
  });

  it("describes every picture for people who can't see it", () => {
    for (const shot of allShown) {
      expect(shot.alt.trim().length, shot.src).toBeGreaterThan(20);
      expect(shot.alt, shot.src).not.toMatch(/^(screenshot|image|picture) of/i);
    }
  });

  it("gives every picture a real size", () => {
    for (const shot of allShown) {
      expect(shot.width, shot.src).toBeGreaterThan(0);
      expect(shot.height, shot.src).toBeGreaterThan(0);
    }
  });

  it("shows the same entry in the light and dark hero", () => {
    expect(heroShots.light.src).toBe("/screenshots/desktop/secret.webp");
    expect(heroShots.dark.src).toBe("/screenshots/desktop/secret-dark.webp");
  });

  it("shows sharing as three screens, each with a caption", () => {
    expect(sharingShots).toHaveLength(3);
    for (const item of [...sharingShots, ...tourPhones]) {
      expect(item.caption.trim(), item.shot.src).not.toBe("");
    }
  });
});

describe("clips", () => {
  const clips = allShown.flatMap((shot) => (shot.clip ? [shot.clip] : []));

  it("records every phone picture", () => {
    for (const item of [...tourPhones, ...sharingShots]) {
      expect(item.shot.clip, item.shot.src).toBeDefined();
    }
  });

  it("records the Mac pictures too", () => {
    expect(heroShots.light.clip?.src).toBe("/clips/desktop/secret.mp4");
    expect(heroShots.dark.clip?.src).toBe("/clips/desktop/secret-dark.mp4");
    expect(tourDesktop.shot.clip?.src).toBe("/clips/desktop/secret-shared.mp4");
  });

  it("plays the fingerprint recording on the security page", () => {
    expect(fingerprintShot.shot.clip?.src).toBe("/clips/ios/invite-check-key.mp4");
  });

  it("points every clip at an MP4 and a poster that exist", () => {
    for (const clip of clips) {
      const file = path.join(PUBLIC_DIR, clip.src);
      expect(existsSync(file), clip.src).toBe(true);
      // An ISO media file opens with an ftyp box: bytes 4 to 8.
      expect(readFileSync(file).subarray(4, 8).toString("latin1"), clip.src).toBe("ftyp");
      expect(existsSync(path.join(PUBLIC_DIR, clip.poster)), clip.poster).toBe(true);
    }
  });

  it("gives every clip a poster of its own", () => {
    // Clips that start on the same screen once shared a first frame, so two
    // cards showed one picture; each poster is chosen to match its caption.
    const digests = new Set(clips.map((clip) => createHash("sha256").update(readFileSync(path.join(PUBLIC_DIR, clip.poster))).digest("hex")));
    expect(digests.size).toBe(new Set(clips.map((clip) => clip.poster)).size);
  });

  /** A clip's length in seconds, from its movie header (mvhd): timescale and duration. */
  function clipSeconds(file: string): number {
    const bytes = readFileSync(file);
    const box = bytes.indexOf("mvhd");
    expect(box, file).toBeGreaterThan(0);
    const isVersion1 = bytes[box + 4] === 1;
    const timescale = bytes.readUInt32BE(box + (isVersion1 ? 24 : 16));
    const duration = isVersion1 ? Number(bytes.readBigUInt64BE(box + 28)) : bytes.readUInt32BE(box + 20);
    return duration / timescale;
  }

  it("takes every poster from inside its clip", () => {
    for (const clip of clips) {
      const seconds = clipSeconds(path.join(PUBLIC_DIR, clip.src));
      expect(clip.posterAt, clip.src).toBeGreaterThanOrEqual(0);
      expect(clip.posterAt, clip.src).toBeLessThan(seconds);
    }
  });

  it("keeps no poster time for a clip that is gone", () => {
    const used = new Set(clips.map((clip) => clip.src.replace(/^\/clips\/|\.mp4$/g, "")));
    expect(Object.keys(POSTER_AT).filter((key) => !used.has(key))).toEqual([]);
  });

  it("says what happens in every clip", () => {
    for (const clip of clips) {
      expect(clip.description.trim().length, clip.src).toBeGreaterThan(40);
    }
  });
});

describe("AppShot", () => {
  it("frames the desktop app as a window and a phone app as a phone", () => {
    expect(renderToStaticMarkup(<AppShot shot={heroShots.light} sizes="100vw" />)).toContain("shot--desktop");
    expect(renderToStaticMarkup(<AppShot shot={tourPhones[0].shot} sizes="100vw" />)).toContain("shot--phone");
  });

  it("carries the description and the size onto the image", () => {
    const html = renderToStaticMarkup(<AppShot shot={heroShots.light} sizes="100vw" />);
    expect(html).toContain('width="2080"');
    expect(html).toContain('height="1400"');
    expect(html).toContain("The Klavyn desktop app.");
  });

  it("puts the caption under the picture", () => {
    const html = renderToStaticMarkup(<AppFigure item={sharingShots[0]} sizes="100vw" />);
    expect(html).toContain("<figcaption>You enter their email.</figcaption>");
  });

  /** The opening tag of the first element matching `tag.className`, for checks that don't depend on attribute order. */
  function openingTag(html: string, tag: string, className: string): string {
    const match = html.match(new RegExp(`<${tag}\\b[^>]*class="${className}"[^>]*>`));
    expect(match, `<${tag} class="${className}">`).not.toBeNull();
    return match![0];
  }

  /** How React writes text into an attribute. */
  const escaped = (text: string) =>
    text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const item = tourPhones[0];
  const html = () => renderToStaticMarkup(<AppFigure item={item} sizes="100vw" />);

  it("plays a recording silently in a loop, with its poster showing until it does", () => {
    const video = openingTag(html(), "video", "shot__clip");
    for (const attribute of ['muted=""', 'loop=""', 'playsInline=""', 'preload="none"', 'aria-hidden="true"']) {
      expect(video).toContain(attribute);
    }
    expect(video).not.toMatch(/poster=|autoplay/i);
    // First play from the poster's moment, so starting doesn't cut away from it.
    expect(html()).toContain(`src="${item.shot.clip?.src}#t=${item.shot.clip?.posterAt}"`);
  });

  it("draws the poster as a lazy image under the clip, so a hidden or far-off one isn't fetched", () => {
    const poster = openingTag(html(), "img", "shot__poster");
    expect(poster).toContain(encodeURIComponent(item.shot.clip!.poster));
    expect(poster).toContain('loading="lazy"');
    expect(poster).toContain('alt=""');
  });

  it("describes the recording on its wrapper, and keeps the described still for reduced motion", () => {
    const wrapper = openingTag(html(), "span", "shot__motion");
    expect(wrapper).toContain('role="img"');
    expect(wrapper).toContain(`aria-label="${escaped(item.shot.clip!.description)}"`);
    const still = openingTag(html(), "img", "shot__still");
    expect(still).toContain(`alt="${escaped(item.shot.alt)}"`);
    expect(still).not.toMatch(/fetchPriority|preload/i);
  });

  it("offers a way to stop the recording, named after its caption", () => {
    const button = openingTag(html(), "button", "shot__toggle");
    expect(button).toContain('type="button"');
    expect(button).toContain(`aria-label="${escaped(`Pause the recording: ${item.caption}`)}"`);
  });

  it("draws a picture without a recording as a plain image", () => {
    const still = { ...heroShots.light, clip: undefined };
    const html = renderToStaticMarkup(<AppShot shot={still} sizes="100vw" />);
    expect(html).toContain('alt="');
    expect(html).not.toContain("<video");
    expect(html).not.toContain("shot--clip");
  });
});
