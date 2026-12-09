import { site } from "@/lib/site";

/**
 * What a visitor can install today, per platform. The download section, the
 * hero, the FAQ and the SoftwareApplication structured data all read this
 * list, so publishing a new platform is a one-line change here (flip its
 * `status`) and nothing on the site can claim a platform that has no build.
 *
 * Facts come from the Klavyn release notes (.github/release-notes.md) and
 * the installers published on download.klavyn.com.
 */
export type PlatformStatus = "available" | "testflight" | "next-release" | "not-distributed";

/** The public invitation to the iOS beta. Anyone with the link can join. */
export const TESTFLIGHT_URL = "https://testflight.apple.com/join/dQXPJz6t";

/**
 * A platform's stable id. It is what download-click counts record, so it
 * never changes when a display name does: renaming one would split the
 * history in two.
 */
export type PlatformId = "macos" | "android" | "windows" | "linux" | "ios";

export type Platform = {
  id: PlatformId;
  /** Display name, also used in structured data's operatingSystem. */
  name: string;
  status: PlatformStatus;
  /** What the download is, in a few words. */
  file: string;
  /** What to do the first time, in order. Unsigned builds need these. */
  firstLaunch: readonly string[];
  /**
   * Where to get it, when that is not the download page: the installer
   * itself, or for a TestFlight beta, which has no file there at all, its
   * invitation.
   */
  link?: string;
};

/**
 * The newest build of one installer. The download host keeps a fixed name
 * under latest/ for each, replaced by every release, so this link never goes
 * stale the way a versioned file name would.
 */
function latestInstaller(fileName: string): string {
  return `${site.downloadUrl}/latest/${fileName}`;
}

export const platforms: readonly Platform[] = [
  {
    id: "macos",
    name: "macOS",
    status: "available",
    file: "Universal .dmg (Apple silicon and Intel)",
    link: latestInstaller("klavyn_universal.dmg"),
    firstLaunch: [
      "Open the .dmg and drag Klavyn to Applications.",
      "The first launch is refused because the app isn’t signed yet. Open System Settings → Privacy & Security and choose Open Anyway.",
    ],
  },
  {
    id: "android",
    name: "Android",
    status: "available",
    file: "arm64 .apk",
    link: latestInstaller("klavyn_arm64.apk"),
    firstLaunch: [
      "Download the .apk on your phone and open it.",
      "Allow installs from this source when Android asks. It isn’t in the Play Store, so it won’t update itself: come back here for each new version.",
    ],
  },
  {
    id: "windows",
    name: "Windows",
    status: "not-distributed",
    file: "Installer",
    firstLaunch: ["SmartScreen will warn about an unsigned installer: choose More info, then Run anyway."],
  },
  {
    id: "linux",
    name: "Linux",
    status: "not-distributed",
    file: ".deb and .AppImage",
    firstLaunch: ["Install the .deb with apt, or make the .AppImage executable and run it."],
  },
  {
    id: "ios",
    name: "iOS",
    status: "testflight",
    file: "TestFlight beta",
    firstLaunch: [
      "Install Apple’s TestFlight app from the App Store.",
      "Open the invitation on your iPhone, choose Accept, then Install.",
    ],
    link: TESTFLIGHT_URL,
  },
];

/** How each status reads on a platform card. */
export const STATUS_LABELS: Record<PlatformStatus, string> = {
  available: "Download now",
  testflight: "Join on TestFlight",
  "next-release": "Next release",
  "not-distributed": "Not distributed yet",
};

/**
 * The download page: every current installer, with the release notes that
 * say what changed and how to get past each platform's warning.
 */
export const downloadPageUrl = `${site.downloadUrl}/`;

/**
 * Where a platform's status pill leads, or `null` when there is nothing to
 * fetch yet. An installer is on the download page unless the platform says
 * otherwise; a TestFlight beta is only ever at its own invitation.
 */
export function platformLink(platform: Pick<Platform, "status" | "link">): string | null {
  if (platform.status === "available") return platform.link ?? downloadPageUrl;
  if (platform.status === "testflight") return platform.link ?? null;
  return null;
}

/** Platforms with an installer attached to the current release. */
export function availablePlatforms(list: readonly Platform[] = platforms): Platform[] {
  return list.filter((platform) => platform.status === "available");
}

/**
 * Joins names the way a sentence would: "macOS", "macOS and Android",
 * "macOS, Windows and Android". Empty input gives an empty string.
 */
export function listNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
