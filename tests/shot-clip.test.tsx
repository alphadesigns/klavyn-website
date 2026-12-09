// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import { AppShot } from "@/components/AppShot";
import { REDUCED_MOTION, VISIBLE_SHARE } from "@/components/ShotClip";
import { heroShots, tourPhones } from "@/content/screenshots";

// React only batches act() updates in an environment that says it is a test.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/* The browser's edges, stubbed: what is on screen, the motion setting, and the media element. */

let reportVisibility: (isVisible: boolean) => void;
let observedThreshold: number | number[] | undefined;

class FakeIntersectionObserver {
  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    observedThreshold = options?.threshold;
    reportVisibility = (isVisible) =>
      callback([{ isIntersecting: isVisible } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
  observe() {}
  disconnect() {}
}

let isMotionReduced = false;
const motionListeners = new Set<() => void>();
function setReducedMotion(value: boolean) {
  isMotionReduced = value;
  for (const listener of motionListeners) listener();
}

let play: Mock<() => Promise<void>>;
let pause: Mock<() => void>;

let container: HTMLElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  isMotionReduced = false;
  motionListeners.clear();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return query === REDUCED_MOTION && isMotionReduced;
    },
    addEventListener: (_: string, listener: () => void) => motionListeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => motionListeners.delete(listener),
  }));
  play = vi.fn<() => Promise<void>>(() => Promise.resolve());
  pause = vi.fn<() => void>();
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(play);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(pause);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const clipped = tourPhones[0];

async function show(label = clipped.caption) {
  await act(async () => root.render(<AppShot shot={clipped.shot} sizes="270px" label={label} />));
}

async function scrollIntoView(isVisible = true) {
  await act(async () => reportVisibility(isVisible));
}

const toggle = () => container.querySelector<HTMLButtonElement>(".shot__toggle")!;

describe("ShotClip", () => {
  it("waits until enough of it is on screen", async () => {
    await show();
    expect(observedThreshold).toBe(VISIBLE_SHARE);
    expect(play).not.toHaveBeenCalled();
    await scrollIntoView();
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("stops when scrolled away", async () => {
    await show();
    await scrollIntoView();
    pause.mockClear();
    await scrollIntoView(false);
    expect(pause).toHaveBeenCalled();
  });

  it("pauses and plays again from its button, which says which it will do", async () => {
    await show();
    await scrollIntoView();
    expect(toggle().getAttribute("aria-label")).toBe(`Pause the recording: ${clipped.caption}`);

    await act(async () => toggle().click());
    expect(pause).toHaveBeenCalled();
    expect(toggle().getAttribute("aria-label")).toBe(`Play the recording: ${clipped.caption}`);
    expect(toggle().dataset.paused).toBe("true");

    play.mockClear();
    await act(async () => toggle().click());
    expect(play).toHaveBeenCalledTimes(1);
    expect(toggle().dataset.paused).toBe("false");
  });

  it("shows the play button when the browser refuses to start it", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    play.mockImplementation(() => Promise.reject(new DOMException("Autoplay is off", "NotAllowedError")));
    await show();
    await scrollIntoView();
    expect(toggle().dataset.paused).toBe("true");
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining(clipped.shot.clip!.src), expect.anything());
  });

  it("takes no notice of a start cut short by its own pause", async () => {
    play.mockImplementation(() => Promise.reject(new DOMException("Interrupted by pause()", "AbortError")));
    await show();
    await scrollIntoView();
    expect(toggle().dataset.paused).toBe("false");
  });

  it("never plays for someone who asks for reduced motion", async () => {
    isMotionReduced = true;
    await show();
    await scrollIntoView();
    expect(play).not.toHaveBeenCalled();
  });

  it("follows the motion setting when it changes on an open page", async () => {
    await show();
    await scrollIntoView();
    pause.mockClear();
    await act(async () => setReducedMotion(true));
    expect(pause).toHaveBeenCalled();

    play.mockClear();
    await act(async () => setReducedMotion(false));
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("names the pause button without a label when it has none", async () => {
    await act(async () => root.render(<AppShot shot={clipped.shot} sizes="270px" />));
    expect(toggle().getAttribute("aria-label")).toBe("Pause the recording");
  });

  // Server output, which is what visitors receive; each render starts with
  // no record of what was preloaded before, so test order can't matter.
  const preloadsIn = (html: string) => html.match(/<link rel="preload"[^>]*>/g) ?? [];

  it("preloads the hero's poster, and nothing for its hidden still", () => {
    const hero = heroShots.light;
    const preloads = preloadsIn(renderToString(<AppShot shot={hero} sizes="560px" priority />));
    expect(preloads).toHaveLength(1);
    expect(preloads[0]).toContain(encodeURIComponent(hero.clip!.poster));
    expect(preloads[0]).not.toContain(encodeURIComponent(hero.src));
    expect(preloads[0]).toContain('fetchPriority="high"');
  });

  it("preloads nothing for a clip without priority, like the other theme's hero", () => {
    expect(preloadsIn(renderToString(<AppShot shot={heroShots.dark} sizes="560px" />))).toEqual([]);
    expect(preloadsIn(renderToString(<AppShot shot={clipped.shot} sizes="270px" />))).toEqual([]);
  });

  it("still loads a plain picture with priority", async () => {
    const still = { ...heroShots.light, clip: undefined };
    await act(async () => root.render(<AppShot shot={still} sizes="100vw" priority />));
    expect(container.querySelector("img")?.getAttribute("alt")).toBe(still.alt);
  });
});
