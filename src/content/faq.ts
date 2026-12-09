import { availablePlatforms, listNames, platforms, type Platform } from "@/content/download";

/**
 * Questions shown on the home page and emitted as FAQPage structured data.
 * One source for both, so the markup Google reads always matches what a
 * visitor sees (a mismatch makes the rich result ineligible).
 */
export type FaqItem = { question: string; answer: string };

/**
 * The platforms answer, built from the download data so it changes the
 * moment a platform's status does.
 */
export function platformsAnswer(list: readonly Platform[] = platforms): string {
  const names = (status: Platform["status"]) =>
    listNames(list.filter((platform) => platform.status === status).map((platform) => platform.name));
  const installable = listNames(availablePlatforms(list).map((platform) => platform.name));
  const onTestFlight = names("testflight");
  const upcoming = names("next-release");
  const unreleased = names("not-distributed");

  const sentences = [
    installable
      ? `Installers for ${installable} are on the download page today.`
      : "There’s no installer to download yet.",
  ];
  if (onTestFlight) sentences.push(`${onTestFlight} is in beta on TestFlight; the invitation is in the download section.`);
  if (upcoming) sentences.push(`${upcoming} builds come with the next release.`);
  if (unreleased) sentences.push(`${unreleased} isn’t distributed yet.`);
  sentences.push("Each platform gets its own native look, and one account works on all of them.");
  return sentences.join(" ");
}

export const faq: FaqItem[] = [
  {
    question: "Do I need to be technical to use it?",
    answer:
      "No. Install the app, create an account with your email and a passphrase, and you’re in. There’s no server to set up: the app signs in to our service for you.",
  },
  {
    question: "Can you read my passwords?",
    answer:
      "No. Your device turns your passphrase into a key, and every password is locked with a key of its own before it leaves. We store that scrambled data and the name you gave each password. We can see those names and who shares with whom, and so can Cloudflare, which carries every connection to us, but never what’s inside. The security page names the exact methods.",
  },
  {
    question: "What happens if I forget my passphrase?",
    answer:
      "Your vault can’t be recovered, by you, by us or by anyone else. That’s the price of a service that holds nothing it could unlock. You can change your passphrase at any time while you still know it.",
  },
  {
    question: "Do I need to run a server?",
    answer:
      "No. Every copy of the app signs in to our service at vault.klavyn.com, and that’s the only one it uses. During pre-release it’s a test service: its data may be wiped between versions, so use made-up passwords.",
  },
  {
    question: "How do I share a password with someone?",
    answer:
      "They create an account of their own. You open the password, enter their email and the short code (a key fingerprint) they read out to you over a call or in person, and send the invite. They get that one password and nothing else. You can take access back at any time, and from then on they can’t read later changes.",
  },
  {
    question: "Why do I have to confirm a code when I share?",
    answer:
      "The app gets the other person’s key from the server. A tampered server could hand you its own key instead of your friend’s. Checking the code with them directly, away from the app, means you only ever share with the person you meant to. After the first time, Klavyn remembers it.",
  },
  {
    question: "Which platforms does it run on?",
    answer: platformsAnswer(),
  },
  {
    question: "How much does it cost?",
    answer: "Nothing during pre-release: no subscription and no fee per person while Klavyn is being tested.",
  },
  {
    question: "Is it ready for my real passwords?",
    answer:
      "Not yet. Klavyn is pre-release: the way data is stored can still change between versions. An export file carries your vault from one version to the next, but keep your current password manager until a stable release, and report anything that goes wrong.",
  },
];
