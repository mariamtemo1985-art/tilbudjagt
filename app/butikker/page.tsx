import type { Metadata } from "next";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import CookieSettingsLink from "@/components/cookie-settings-link";
import { Tag } from "lucide-react";
import { INDEXABLE_STORE_SLUGS } from "@/lib/indexable-stores";
import { DECLARED_STORES } from "@/lib/declared-stores";
import { getFeedStoreCount } from "@/lib/feed-stores";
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
  const partnerCount = indexableStores.filter((store) => store.status === "partner").length;
  const directCount = indexableStores.length - partnerCount;
  const feedStoreCount = getFeedStoreCount();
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
      <SiteHeader />
      <SponsoredBanner />
      <div className="wrap">
        <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_STORES} />
      </div>
      <StoreBrowser
        stores={indexableStores}
        indexableSlugs={Array.from(INDEXABLE_STORE_SLUGS)}
      />
      <details className="wrap stores-scope">
        <summary>
          Om butiksoversigten: {indexableStores.length} butikker, {partnerCount} partnere og {directCount} direkte links
        </summary>
        <p className="stores-scope-note">
          Her er alle {indexableStores.length} butikker, der optræder med varer,
          rabatkoder eller links på TilbudJagt: {partnerCount} godkendte partnere og{" "}
          {directCount} direkte links. {INDEXABLE_STORE_SLUGS.size} har en
          uddybende butiksside; de øvrige kort går direkte til butikken.
          <strong> Partner</strong> betyder, at vi har en aftale og kan modtage en
          provision, hvis du køber via vores link – din pris ændres ikke.
          <strong> Direkte link</strong> betyder, at vi ikke har en aftale, og at
          linket går direkte til butikken uden provision.
        </p>
        <p className="stores-scope-note stores-scope-note-secondary">
          Tællingen her dækker kun de butikker, der vises på TilbudJagt. Vores
          butiksdatabase indeholder flere butikker, men en butik optræder først i
          oversigten, når den har varer, rabatkoder eller links. Prissøgningen på
          forsiden dækker kun de {feedStoreCount} butikker, vi har produktfeeds
          fra – ikke alle danske butikker.
        </p>
      </details>
      <SiteFooter />
    </main>
  );
}
