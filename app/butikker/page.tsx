import type { Metadata } from "next";
import CookieSettingsLink from "@/components/cookie-settings-link";
import { Tag } from "lucide-react";
import { INDEXABLE_STORE_SLUGS } from "@/lib/indexable-stores";
import { DECLARED_STORES } from "@/lib/declared-stores";
import StoreBrowser from "./store-browser";
import AdSlot from "@/components/AdSlot";
import SponsoredBanner from "@/components/SponsoredBanner";
import SiteNav from "@/components/site-nav";
import { languageAlternates } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Butikker – find danske butikker",
  description:
    "Søg blandt danske butikker på navn eller kategori. Se hvilke butikker der er godkendte partnere, og hvilke der kun er direkte links.",
  alternates: {
    canonical: "https://www.tilbudjagt.dk/butikker",
    languages: languageAlternates("/butikker"),
  },
};

export default function StoresPage() {
  const indexableStores = DECLARED_STORES;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Butikker i Danmark",
    numberOfItems: indexableStores.length,
    itemListElement: indexableStores.map((store, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: store.name,
      url: INDEXABLE_STORE_SLUGS.has(store.slug)
        ? `https://www.tilbudjagt.dk/butikker/${store.slug}`
        : store.website,
    })),
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <header className="header wrap">
        <a className="brand" href="/">
          <span className="brand-mark">
            <Tag size={22} />
          </span>
          <span>
            Tilbud<span className="brand-accent">Jagt</span>
            <small>.dk</small>
          </span>
        </a>
        <SiteNav ariaLabel="Hovedmenu">
          <a href="/#butikker">Butikker</a>
          <a href="/about.html">Om os</a>
          <a href="/contact.html">Kontakt</a>
        </SiteNav>
        <div className="header-actions">
          <a className="vip-btn" href="/vip">Tilbudsbrev</a>
        </div>
      </header>
      <SponsoredBanner />
      <div className="wrap">
        <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_STORES} />
      </div>
      <p className="wrap stores-scope-note">
        Her er alle {indexableStores.length} butikker, der optræder med varer,
        rabatkoder eller links på TilbudJagt. {INDEXABLE_STORE_SLUGS.size} har en
        uddybende butiksside; de øvrige kort går direkte til butikken.
        <strong> Partner</strong> betyder, at vi har en aftale og kan modtage en
        provision, hvis du køber via vores link – din pris ændres ikke.
        <strong> Direkte link</strong> betyder, at vi ikke har en aftale, og at
        linket går direkte til butikken uden provision.
      </p>
      <StoreBrowser
        stores={indexableStores}
        indexableSlugs={Array.from(INDEXABLE_STORE_SLUGS)}
      />
      <div className="wrap partner-table-link">
      </div>
      <footer className="footer">
        <div className="wrap footer-inner">
          <a className="brand footer-brand" href="/">
            <span className="brand-mark">
              <Tag size={20} />
            </span>
            <span>
              Tilbud<span className="brand-accent">Jagt</span>
              <small>.dk</small>
            </span>
          </a>
          <p>
            TilbudJagt viser kun tilbud og priser, når de kommer fra butikken selv.
            Kontroller altid pris og vilkår hos butikken.
          </p>
          <nav aria-label="Footer links">
            <a href="/about.html">Om os</a> · <a href="/saadan-vaelger-vi-tilbud.html">Sådan vælger vi tilbud</a> · <a href="/annoncering">Annoncering</a> ·{" "}
            <a href="/contact.html">Kontakt</a> ·{" "}
            <a href="/privacy.html">Privatlivspolitik</a> · <CookieSettingsLink />
          </nav>
        <span>Ansvarlig redaktør: Mariam Sabri Temo</span>
        </div>
      </footer>
    </main>
  );
}
