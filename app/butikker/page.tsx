import type { Metadata } from "next";
import CookieSettingsLink from "@/components/cookie-settings-link";
import { Tag } from "lucide-react";
import { STORES } from "@/lib/stores";
import { INDEXABLE_STORE_SLUGS } from "@/lib/indexable-stores";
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
  const indexableStores = STORES.filter((store) =>
    INDEXABLE_STORE_SLUGS.has(store.slug),
  );
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Butikker i Danmark",
    numberOfItems: indexableStores.length,
    itemListElement: indexableStores.map((store, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: store.name,
      url: `https://www.tilbudjagt.dk/butikker/${store.slug}`,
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
        Vi viser de butikker, vi selv har gennemgået og skrevet en butiksside om.
        Flere kommer til, når vi har kontrolleret deres vilkår, retur og kontaktoplysninger.
      </p>
      <StoreBrowser
        stores={indexableStores}
        indexableSlugs={Array.from(INDEXABLE_STORE_SLUGS)}
      />
      <div className="wrap partner-table-link">
        <a className="text-link" href="/partnere">
          Se partnerstatus og linkdetaljer for alle butikker
        </a>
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
        </div>
      </footer>
    </main>
  );
}
