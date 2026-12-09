import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AppFigure, AppShot } from "@/components/AppShot";
import { allShown, fingerprintShot, heroShots, sharingShots, tourDesktop, tourPhones } from "@/content/screenshots";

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

  it("keeps the desktop pictures still until they are recorded", () => {
    expect(heroShots.light.clip).toBeUndefined();
    expect(tourDesktop.shot.clip).toBeUndefined();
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

  it("plays a recording silently in a loop, with its first frame showing until it does", () => {
    const html = renderToStaticMarkup(<AppShot shot={tourPhones[0].shot} sizes="100vw" />);
    expect(html).toContain("<video");
    expect(html).toMatch(/muted=""/);
    expect(html).toContain('loop=""');
    expect(html).toContain('playsInline=""');
    expect(html).toContain('poster="/clips/ios/vault.poster.webp"');
    expect(html).toContain('src="/clips/ios/vault.mp4"');
    expect(html).not.toContain("autoplay");
  });

  it("keeps the still picture beside the recording, for reduced motion", () => {
    const html = renderToStaticMarkup(<AppShot shot={tourPhones[0].shot} sizes="100vw" />);
    expect(html).toContain("shot__still");
    expect(html).toContain(tourPhones[0].shot.alt);
    expect(html).toContain(`aria-label="${tourPhones[0].shot.clip?.description}"`);
  });

  it("offers a way to stop the recording", () => {
    const html = renderToStaticMarkup(<AppShot shot={tourPhones[0].shot} sizes="100vw" />);
    expect(html).toMatch(/<button type="button" class="shot__toggle" aria-label="Pause the recording">/);
  });

  it("draws a picture without a recording as a plain image", () => {
    const html = renderToStaticMarkup(<AppShot shot={heroShots.light} sizes="100vw" />);
    expect(html).not.toContain("<video");
    expect(html).not.toContain("shot--clip");
  });
});
