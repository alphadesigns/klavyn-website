/**
 * The real app screenshots the site shows, with the text that describes each.
 * Files live in public/screenshots/<platform>/; tests/screenshots.test.ts
 * checks that every entry here points at a file that exists.
 *
 * All of them show made-up accounts on example.com addresses.
 *
 * The files are lossless WebP: pixel for pixel the PNGs they were captured
 * as, at under a third of the size. The desktop ones carry a Display P3
 * colour profile, which has to survive any re-export or their colours shift.
 * To add one: cwebp -lossless -exact -z 9 -metadata icc in.png -o out.webp
 *
 * Some of them also have a clip: a short silent screen recording of the
 * real app doing the thing the picture shows, played in a loop in place of
 * the picture. Clips live in public/clips/<platform>/, as H.264 MP4 (540px
 * wide for phones, 1120 or 1560 for the Mac) with a WebP poster beside them. The poster is a frame picked to
 * match the caption, not the first frame: several clips start on the same
 * vault list, and first frames made two cards show one picture. The
 * picture is still what people who ask for reduced motion see.
 */
export type Platform = "desktop" | "ios" | "android";

export type Screenshot = {
  /** Path from the site root. */
  src: string;
  /** Pixel size of the file, so the page reserves the right space before it loads. */
  width: number;
  height: number;
  /** What the picture shows, for people who can't see it. */
  alt: string;
  platform: Platform;
  /** A recording of the app doing what the picture shows, played in its place. */
  clip?: Clip;
};

export type Clip = {
  /** Path from the site root to the MP4. */
  src: string;
  /** A frame of the clip that matches the caption, shown until it plays or if it can't. */
  poster: string;
  /** Where in the clip the poster was taken, in seconds; the clip's first play starts there. */
  posterAt: number;
  /** What happens in the clip, for people who can't see it. */
  description: string;
};

/** Every screenshot of a platform was captured at one size. */
const PLATFORM_SIZE: Record<Platform, { width: number; height: number }> = {
  desktop: { width: 2080, height: 1400 },
  ios: { width: 1206, height: 2622 },
  android: { width: 1280, height: 2856 },
};

function shot(platform: Platform, name: string, alt: string): Screenshot {
  return { src: `/screenshots/${platform}/${name}.webp`, ...PLATFORM_SIZE[platform], alt, platform };
}

/**
 * Where each poster was cut from its clip, in seconds. Regenerate a poster
 * and this must change with it, or the first play jumps.
 */
export const POSTER_AT: Readonly<Record<string, number>> = {
  "desktop/secret": 8.6,
  "desktop/secret-dark": 8.6,
  "desktop/secret-shared": 6.4,
  "ios/vault": 7.4,
  "ios/copied": 6.0,
  "ios/invite": 10.5,
  "ios/invite-check-key": 12.0,
  "ios/shared": 3.5,
  "android/vault-dark": 0.5,
  "android/locked": 4.8,
};

/** The same screenshot, with the recording at public/clips/<platform>/<name>.mp4 to play in its place. */
function withClip(screenshot: Screenshot, name: string, description: string): Screenshot {
  const key = `${screenshot.platform}/${name}`;
  const posterAt = POSTER_AT[key];
  if (posterAt === undefined) throw new Error(`No poster time recorded for the clip ${key}`);
  const base = `/clips/${key}`;
  return { ...screenshot, clip: { src: `${base}.mp4`, poster: `${base}.poster.webp`, posterAt, description } };
}

/** A screenshot with the sentence shown under it. */
export type CaptionedScreenshot = { shot: Screenshot; caption: string };

/** The hero picture, in the light and dark themes. */
export const heroShots = {
  light: withClip(
    shot(
      "desktop",
      "secret",
      "The Klavyn desktop app. A list of saved passwords on the left, grouped under Home, Money and Work. The Streaming entry is open, showing its username, a hidden password, web address, notes and that it is shared with sam@example.com.",
    ),
    "secret",
    "The Klavyn desktop app on a Mac. The pointer opens the Streaming entry from the list, reveals its password, which starts a countdown to hiding it again, and copies it: a message says the clipboard clears in 30 seconds.",
  ),
  dark: withClip(
    shot("desktop", "secret-dark", "The same Streaming entry in the Klavyn desktop app, in the dark theme."),
    "secret-dark",
    "The same in the dark theme: the Streaming entry is opened, its password revealed and then copied, and the clipboard clears in 30 seconds.",
  ),
} as const;

/** "A look inside": the desktop app first, then the phone apps. */
export const tourDesktop: CaptionedScreenshot = {
  shot: withClip(
    shot(
      "desktop",
      "secret-shared",
      "The Home Wi-Fi entry in the desktop app. Under Sharing, sam@example.com can view it and an invite to maya@example.com is pending.",
    ),
    "secret-shared",
    "The Home Wi-Fi entry is opened in the desktop app. Under Sealed for, sam@example.com can view it and an invite to maya@example.com is pending. Then Invite People is opened and alex@example.com is typed in.",
  ),
  caption: "On a Mac. Each password shows who can see it, and who you’ve invited.",
};

export const tourPhones: readonly CaptionedScreenshot[] = [
  {
    shot: withClip(
      shot("ios", "vault", "The vault on an iPhone: passwords listed under Home, Money and Work, each with a copy button."),
      "vault",
      "The vault on an iPhone. Tapping Work, then Money, narrows the list to that project, and All brings everything back. Then the copy button on Home Wi-Fi is tapped, and a message says the password was copied and the clipboard clears in 30 seconds.",
    ),
    caption: "On an iPhone. Everything in one list, grouped your way.",
  },
  {
    shot: withClip(
      shot(
        "ios",
        "copied",
        "An entry on an iPhone with its password shown and a countdown. A message reads: Password copied, clipboard clears in 30 seconds.",
      ),
      "copied",
      "The Streaming entry is opened on an iPhone. Its password is shown and then copied, a message says the clipboard clears in 30 seconds, and a countdown under the password starts.",
    ),
    caption: "Copy a password and the clipboard clears itself after 30 seconds.",
  },
  {
    shot: withClip(
      shot("android", "vault-dark", "The vault on an Android phone in the dark theme, with a banner saying one invitation is waiting."),
      "vault-dark",
      "The vault on an Android phone in the dark theme. The Home and Money filters each narrow the list, All brings everything back, the list scrolls down and up again, and a password is copied.",
    ),
    caption: "On Android, in dark. Each system gets its own look.",
  },
  {
    shot: withClip(
      shot(
        "android",
        "locked",
        "The lock screen on an Android phone. It reads Vault locked and asks for the vault passphrase, with an Unlock vault button.",
      ),
      "locked",
      "On an Android phone, Lock now is tapped in Account and the screen changes to Vault locked. The passphrase is typed in, the vault unlocks, and the list of passwords comes back.",
    ),
    caption: "It locks itself. Only your passphrase opens it again.",
  },
];

/** The three screens of sharing one password, in the order they happen. */
export const sharingShots: readonly CaptionedScreenshot[] = [
  {
    shot: withClip(
      shot("ios", "invite", "The Invite people screen on an iPhone, with maya@example.com typed into the email field."),
      "invite",
      "On an iPhone, Invite is tapped on the Streaming entry, and maya@example.com is typed into the Invite people screen.",
    ),
    caption: "You enter their email.",
  },
  {
    shot: withClip(
      shot(
        "ios",
        "invite-check-key",
        "The Check their keys screen on an iPhone. It asks for the fingerprint of maya@example.com before the invite can go ahead.",
      ),
      "invite-check-key",
      "The Check their keys screen on an iPhone. Maya's fingerprint is typed in group by group, the app confirms all six groups match, and only then is the invite sent: a message reads Invited maya@example.com.",
    ),
    caption: "You type the code they read out to you.",
  },
  {
    shot: withClip(
      shot(
        "ios",
        "shared",
        "The Shared screen on an iPhone. An invitation to Analytics dashboard from maya@example.com has Decline and Accept buttons.",
      ),
      "shared",
      "On an iPhone, the Shared tab shows an invitation to Analytics dashboard from maya@example.com. Accept is tapped, a message says it was added to the vault, and it moves into the list shared with you.",
    ),
    caption: "They accept, and it appears in their vault.",
  },
];

/** The fingerprint check, shown beside its explanation on the security page. */
export const fingerprintShot: CaptionedScreenshot = {
  shot: sharingShots[1].shot,
  caption: "The app won’t send an invite until the fingerprint you typed matches.",
};

/** Everything above, for checks that run over all of it. */
export const allShown: readonly Screenshot[] = [
  heroShots.light,
  heroShots.dark,
  tourDesktop.shot,
  ...tourPhones.map((item) => item.shot),
  ...sharingShots.map((item) => item.shot),
  fingerprintShot.shot,
];
