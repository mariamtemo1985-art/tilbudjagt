import type { Metadata } from "next";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import { ArrowRight, BookOpen, Search, Store, Tag } from "lucide-react";
import CookieSettingsLink from "@/components/cookie-settings-link";
import SiteNav from "@/components/site-nav";

export const metadata: Metadata = {
  title: "Siden findes ikke",
  description:
    "Siden findes ikke på TilbudJagt.dk. Gå til forsiden, butikkerne eller de redaktionelle guides.",
};

const POPULAR = [
  { href: "/butikker", label: "Alle butikker", text: "Butikker i 8 kategorier" },
  { href: "/guides", label: "Redaktionelle guides", text: "Guides om pris, retur og forbrug" },
  { href: "/rabatkoder", label: "Rabatkoder", text: "Aktive koder fra godkendte partnere" },
  { href: "/ugens-tilbud", label: "Ugens tilbud", text: "Udvalgte varer med tydelig prisnote" },
];

export default function NotFound() {
  return (
    <main>
      <SiteHeader />

      <section className="wrap notfound">
        <span className="eyebrow muted">FEJL 404</span>
        <h1>Siden findes ikke</h1>
        <p className="guide-article-lead">
          Vi kunne ikke finde den side, du leder efter. Den kan være flyttet,
          eller linket kan være skrevet forkert. Prøv forsiden, butikkerne eller
          en af vores guides i stedet.
        </p>

        <form className="notfound-search" action="/butikker" method="get" role="search">
          <label htmlFor="notfound-q">Søg efter en butik</label>
          <div>
            <Search size={17} aria-hidden="true" />
            <input
              id="notfound-q"
              name="q"
              type="search"
              placeholder="Fx Netto, Elgiganten eller JYSK"
              autoComplete="off"
            />
            <button type="submit">Søg</button>
          </div>
        </form>

        <div className="notfound-actions">
          <a className="partner-cta" href="/">
            Til forsiden <ArrowRight size={16} />
          </a>
          <a className="text-link" href="/butikker">
            <Store size={15} /> Se alle butikker
          </a>
          <a className="text-link" href="/guides">
            <BookOpen size={15} /> Læs guides
          </a>
        </div>

        <div className="notfound-popular">
          <h2>Populære sider</h2>
          <div className="notfound-grid">
            {POPULAR.map((item) => (
              <a href={item.href} key={item.href}>
                <strong>{item.label}</strong>
                <span>{item.text}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
