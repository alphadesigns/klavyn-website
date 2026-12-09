/**
 * Site-wide facts. Everything the pages, metadata and structured data say
 * about the product comes from here, so a change (a new domain, a new
 * download address) is made once.
 */

import { logo } from "@/lib/logo";

/** Used when NEXT_PUBLIC_SITE_URL is unset, e.g. local development. */
const FALLBACK_SITE_URL = "http://localhost:3000";

/**
 * Normalises a configured site URL: requires http(s), drops any path, query
 * or trailing slash, so `${siteUrl}/security` is always well formed.
 *
 * @throws Error when the value is not an absolute http(s) URL. A bad value
 *   would otherwise ship broken canonical links and sitemap entries silently.
 */
export function normaliseSiteUrl(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return FALLBACK_SITE_URL;

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`NEXT_PUBLIC_SITE_URL is not a valid URL: "${value}"`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(
      `NEXT_PUBLIC_SITE_URL must use http or https, got "${parsed.protocol}" in "${value}"`,
    );
  }
  return parsed.origin;
}

export const site = {
  name: "Klavyn",
  /** Under 60 characters so search results show it whole. */
  title: "Klavyn · End-to-end encrypted passwords",
  /** Under 160 characters for the same reason. */
  description:
    "A password manager for you, your family or your team. Passwords are locked on your device, so even our server can’t read them. Free during pre-release.",
  url: normaliseSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),
  /** The service every build of the app signs in to, and the only one. */
  serviceHost: "vault.klavyn.com",
  /** Where the installers and their release notes are published. */
  downloadUrl: "https://download.klavyn.com",
  /** Where questions, bug reports and security reports go. */
  contactEmail: "hello@alphadesigns.dev",
  /** Who runs the service and owns the software, as the terms name them. */
  owner: "Gatherright Technologies Limited, trading as Alphadesigns",
  version: "0.10.0",
  /** Brand evergreen, from the logo. */
  themeColor: logo.colors.evergreen,
  locale: "en_US",
  keywords: [
    "end-to-end encrypted password manager",
    "password manager for families",
    "password manager for teams",
    "password sharing",
    "Argon2id",
    "X25519",
  ],
} as const;

export const nav = [
  { href: "/#features", label: "Features" },
  { href: "/#download", label: "Download" },
  { href: "/security", label: "Security" },
  { href: "/#faq", label: "FAQ" },
] as const;

/** Routes listed in the sitemap, with how often their content changes. */
export const routes = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/security", changeFrequency: "monthly", priority: 0.8 },
  // Linked from the Google consent screen as well as the footer, so they are
  // in the sitemap even though they are not pages anyone browses to.
  { path: "/privacy", changeFrequency: "monthly", priority: 0.3 },
  { path: "/terms", changeFrequency: "monthly", priority: 0.3 },
] as const;

export function absoluteUrl(path: string): string {
  return new URL(path, site.url).toString();
}
