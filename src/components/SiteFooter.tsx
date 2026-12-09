import { Sentences } from "@/components/Sentences";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";

/** The year the software was first published, as LICENSE gives it. */
const COPYRIGHT_YEAR = 2026;

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__inner">
          <div>
            <Link href="/" className="brand">
              <Image src="/logo.svg" alt="" width={28} height={28} />
              {site.name}
            </Link>
            <Sentences text="End-to-end encrypted passwords for you, your family or your team." />
          </div>
          <nav aria-labelledby="footer-product">
            <h2 id="footer-product">Product</h2>
            <ul>
              <li><Link href="/#features">Features</Link></li>
              <li><Link href="/security">Security model</Link></li>
              <li><Link href="/#download">Download</Link></li>
              <li><Link href="/#faq">FAQ</Link></li>
            </ul>
          </nav>
          <nav aria-labelledby="footer-contact">
            <h2 id="footer-contact">Contact</h2>
            <ul>
              <li><a href={`mailto:${site.contactEmail}`}>Report a problem</a></li>
              <li><a href={`mailto:${site.contactEmail}`}>Report a security issue</a></li>
              <li><a href={site.downloadUrl}>Release notes</a></li>
            </ul>
          </nav>
        </div>
        <p className="site-footer__legal">
          © {COPYRIGHT_YEAR} {site.owner}. Version {site.version}, pre-release.{" "}
          <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link>
        </p>
      </div>
    </footer>
  );
}
