import Link from "next/link";
import "./footer.css";

const links = [
  { label: "Jak to działa", href: "#jak-to-dziala" },
  { label: "Szablony", href: "#szablony" },
  { label: "Cennik", href: "#cennik" },
  { label: "FAQ", href: "#faq" },
] as const;

export function SiteFooter() {
  return (
    <footer className="landing-footer">
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-about">
            <Link href="/" className="footer-brand" aria-label="Multisport Web Page Creator – strona główna">
              <svg width="48" height="38" viewBox="0 0 48 38" fill="none" aria-hidden="true">
                <path d="M14 3H23L9 29H0L14 3ZM27 3H36L22 29H13L27 3ZM40 3H48L29 37H20L40 3Z" fill="var(--primary)"/>
              </svg>
              <span><b>MULTISPORT</b><small>WEB PAGE CREATOR</small></span>
            </Link>
            <p>Profesjonalne strony internetowe dla branży sportu i fitness.</p>
          </div>
          <nav className="footer-nav" aria-label="Nawigacja stopki">
            {links.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
          </nav>
        </div>
        <div className="footer-bottom">© {new Date().getUTCFullYear()} Multisport Web Page Creator</div>
      </div>
    </footer>
  );
}
