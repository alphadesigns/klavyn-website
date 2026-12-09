"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/icons";
import type { Clip, Screenshot } from "@/content/screenshots";

/** How much of a clip must be on screen before it plays. */
const VISIBLE_SHARE = 0.35;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

type ShotClipProps = {
  shot: Screenshot & { clip: Clip };
  sizes: string;
  priority?: boolean;
};

/**
 * A recording of the app, looping silently while it is on screen, with the
 * screenshot it replaces kept for people who ask for reduced motion (CSS
 * shows one or the other). It plays only once in view, and stops when
 * scrolled away, so a page of them costs nothing off screen. The pause
 * button is there because anything that moves on its own for more than
 * five seconds has to be stoppable (WCAG 2.2.2).
 */
export function ShotClip({ shot, sizes, priority = false }: ShotClipProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [isPaused, setPaused] = useState(false);
  const [isInView, setInView] = useState(false);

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
    const shouldPlay = isInView && !isPaused && !window.matchMedia(REDUCED_MOTION).matches;
    if (!shouldPlay) {
      element.pause();
      return;
    }
    element.play().catch((error: unknown) => {
      // A browser may refuse to autoplay even a muted clip (data saver, a
      // policy). The first frame stays up as the poster, which is a fine
      // picture; say so for whoever is debugging and show the play button.
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.warn(`Clip ${shot.clip.src} did not start`, error);
      setPaused(true);
    });
  }, [isInView, isPaused, shot.clip.src]);

  return (
    <>
      <video
        ref={video}
        className="shot__clip"
        width={shot.width}
        height={shot.height}
        poster={shot.clip.poster}
        muted
        loop
        playsInline
        preload="none"
        role="img"
        aria-label={shot.clip.description}
      >
        <source src={shot.clip.src} type="video/mp4" />
      </video>
      <Image
        className="shot__still"
        src={shot.src}
        alt={shot.alt}
        width={shot.width}
        height={shot.height}
        sizes={sizes}
        priority={priority}
      />
      <button
        type="button"
        className="shot__toggle"
        aria-label={isPaused ? "Play the recording" : "Pause the recording"}
        onClick={() => setPaused((paused) => !paused)}
      >
        {isPaused ? <PlayIcon /> : <PauseIcon />}
      </button>
    </>
  );
}
