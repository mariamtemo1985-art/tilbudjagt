import CookieSettingsLink from "@/components/cookie-settings-link";
import { Tag, ExternalLink } from "lucide-react";

export const FOOTER_LINKS: { href: string; label: string }[] = [
  { href: "/rabatkoder", label: "Rabatkoder" },
  { href: "/ugens-tilbud", label: "Ugens tilbud" },
  { href: "/tilbud", label: "Alle tilbud" },
  { href: "/#prissammenligning", label: "Prissammenligning" },
  { href: "/guides", label: "Guides" },
  { href: "/butikker", label: "Butikker" },
  { href: "/about.html", label: "Om os" },
  { href: "/saadan-vaelger-vi-tilbud.html", label: "Sådan vælger vi tilbud" },
  { href: "/redaktion", label: "Redaktion" },
  { href: "/annoncering", label: "Annoncering" },
  { href: "/contact.html", label: "Kontakt" },
  { href: "/privacy", label: "Privatlivspolitik" },
  { href: "/vilkaar.html", label: "Vilkår" },
  { href: "/cookies.html", label: "Cookies" },
];

/** One footer for every page: same links, same disclosure, same editor line. */
export default function SiteFooter() {
  return (
    <footer className="footer" data-site-footer="1">
      <div className="wrap footer-inner">
        <a className="brand footer-brand" href="/">
          <span className="brand-mark"><Tag size={20} /></span>
          <span>Tilbud<span className="brand-accent">Jagt</span><small>.dk</small></span>
        </a>
        <p>
          TilbudJagt gør det lettere at finde butikker og tilbud. Links kan give os provision. Din pris ændres ikke.
          Tjek altid pris og vilkår hos butikken.
        </p>
        <nav aria-label="Footerlinks" data-site-footer-links="1">
          {FOOTER_LINKS.map((l) => (
            <span key={l.href}><a href={l.href}>{l.label}</a></span>
          ))}
          <span><a href="/sitemap.xml">Sitemap</a></span>
          <span className="footer-cookie-wrap"><CookieSettingsLink /></span>
        </nav>
        {/* Round 18 (31 Dec 2026): operator summary (art. 5 information), never in the intro. */}
        <p className="store-op" data-operator="1">
          TilbudJagt v/ Mariam, Hedensted Kommune, Danmark · <a href="mailto:support@tilbudjagt.dk">support@tilbudjagt.dk</a>
        </p>
        <p className="store-op" data-no-sales="1">
          TilbudJagt sælger og køber ikke varer. Siden viser annoncer og tilbud fra butikker; køb, betaling og levering sker hos butikken.
        </p>
        <span>Ansvarlig redaktør: Mariam · <a href="mailto:support@tilbudjagt.dk">support@tilbudjagt.dk</a></span>
        <span>© {new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Copenhagen", year: "numeric" }).format(new Date())} TilbudJagt.dk</span>
      </div>
    </footer>
  );
}
