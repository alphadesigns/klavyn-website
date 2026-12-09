"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PauseIcon, PlayIcon } from "@/components/icons";
import type { Clip, Screenshot } from "@/content/screenshots";

/** How much of a clip must be on screen before it plays. */
export const VISIBLE_SHARE = 0.35;

export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeToMotionSetting(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const readsReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
// On the server nothing plays anyway; CSS picks the still or the clip.
const readsReducedMotionOnServer = () => false;

type ShotClipProps = {
  shot: Screenshot & { clip: Clip };
  sizes: string;
  /** Names the pause button apart from the others on the page, e.g. the caption. */
  label?: string;
  /** On screen when the page opens: load the poster straight away. */
  priority?: boolean;
};

/**
 * A recording of the app, looping silently while it is on screen, with the
 * screenshot it replaces kept for people who ask for reduced motion (CSS
 * shows one or the other, and the setting is followed live). It plays only
 * once in view and stops when scrolled away, so a page of them costs nothing
 * off screen. The pause button is there because anything that moves on its
 * own for more than five seconds has to be stoppable (WCAG 2.2.2).
 *
 * The poster is an image under the video rather than the video's poster
 * attribute, which browsers fetch even for a video that is hidden: the
 * hero's other theme, or a clip far down the page. As an image it loads
 * lazily, and priority goes to it, never to the still most visitors never
 * see. The clip starts at the poster's moment, so playing doesn't cut away.
 *
 * Each clip keeps its own paused state: pausing the hero and then
 * switching the site's theme shows the other theme's hero playing.
 */
export function ShotClip({ shot, sizes, label, priority = false }: ShotClipProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [isPaused, setPaused] = useState(false);
  const [isInView, setInView] = useState(false);
  const isMotionReduced = useSyncExternalStore(subscribeToMotionSetting, readsReducedMotion, readsReducedMotionOnServer);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: VISIBLE_SHARE,
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (!isInView || isPaused || isMotionReduced) {
      element.pause();
      return;
    }
    element.play().catch((error: unknown) => {
      // A pause() that lands while play() is still starting rejects it with
      // AbortError: that is this component changing its mind, not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return;
      // A browser may refuse to autoplay even a muted clip (Low Power Mode,
      // data saver, a policy). The poster stays up and the play button shows.
      console.warn(`Clip ${shot.clip.src} did not start`, error);
      setPaused(true);
    });
  }, [isInView, isPaused, isMotionReduced, shot.clip.src]);

  const action = isPaused ? "Play" : "Pause";
  return (
    <>
      <span className="shot__motion" role="img" aria-label={shot.clip.description}>
        <Image
          className="shot__poster"
          src={shot.clip.poster}
          alt=""
          width={shot.width}
          height={shot.height}
          sizes={sizes}
          priority={priority}
          // Next 16's priority only preloads; the fetch priority has to be asked for.
          fetchPriority={priority ? "high" : undefined}
        />
        <video
          ref={video}
          className="shot__clip"
          width={shot.width}
          height={shot.height}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
        >
          {/* A media fragment: the first play starts at the poster's frame; the loop restarts at 0. */}
          <source src={`${shot.clip.src}#t=${shot.clip.posterAt}`} type="video/mp4" />
        </video>
      </span>
      <Image className="shot__still" src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} sizes={sizes} />
      <button
        type="button"
        className="shot__toggle"
        data-paused={isPaused}
        aria-label={label ? `${action} the recording: ${label}` : `${action} the recording`}
        onClick={() => setPaused((paused) => !paused)}
      >
        {isPaused ? <PlayIcon /> : <PauseIcon />}
      </button>
    </>
  );
}
