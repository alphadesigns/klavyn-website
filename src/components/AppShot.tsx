import Image from "next/image";
import { ShotClip } from "@/components/ShotClip";
import type { CaptionedScreenshot, Screenshot } from "@/content/screenshots";

type AppShotProps = {
  shot: Screenshot;
  /**
   * How wide the picture is drawn at each viewport width, as a `sizes` value.
   * It decides which resolution the browser downloads, so it should match the
   * layout the picture sits in.
   */
  sizes: string;
  /** Load straight away. Only for a picture visible when the page opens, and not one with a clip. */
  priority?: boolean;
  /** For a clip: what tells its pause button apart from the others, e.g. the caption. */
  label?: string;
  className?: string;
};

/**
 * One app screenshot in a frame: a window edge for the desktop app, a phone
 * body for the phone apps. A screenshot with a clip plays the recording in
 * its place.
 */
export function AppShot({ shot, sizes, priority = false, label, className }: AppShotProps) {
  const frame = shot.platform === "desktop" ? "shot--desktop" : "shot--phone";
  const { clip } = shot;
  if (clip && priority) {
    // Priority would preload the still, which a clip hides from almost everyone.
    throw new Error(`${shot.src} has a clip, so it cannot be loaded with priority`);
  }
  return (
    <span className={["shot", frame, clip && "shot--clip", className].filter(Boolean).join(" ")}>
      {clip ? (
        <ShotClip shot={{ ...shot, clip }} sizes={sizes} label={label} />
      ) : (
        <Image src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} sizes={sizes} priority={priority} />
      )}
    </span>
  );
}

/** A framed screenshot with its caption underneath. */
export function AppFigure({ item, sizes, className }: { item: CaptionedScreenshot; sizes: string; className?: string }) {
  return (
    <figure className={["shot-figure", className].filter(Boolean).join(" ")}>
      <AppShot shot={item.shot} sizes={sizes} label={item.caption} />
      <figcaption>{item.caption}</figcaption>
    </figure>
  );
}
