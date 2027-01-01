import type { Metadata } from "next";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import CookieSettingsLink from "@/components/cookie-settings-link";
import { ArrowRight, RefreshCw, Tag, TicketPercent } from "lucide-react";
import SiteNav from "@/components/site-nav";
import CouponDirectory from "@/components/coupon-directory";
import StoreLogo from "@/components/store-logo";
import CopyCode from "@/components/copy-code";
import { ACTIVE_COUPONS, COUPONS_CHECKED_DATE, COUPONS_PAGE_UPDATED } from "@/lib/coupons";
import {
  DEALS_META,
  formatDealCheckedAt,
  getActiveDeals,
} from "@/lib/deals";
import { languageAlternates, localePath, type Locale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Rabatkoder og tjekkede tilbud",
  description:
    "Officielle rabatkoder og tjekkede nedsatte produkter fra danske partnerbutikker. Hvert pristjek er dateret, så du kan se, hvor frisk prisen er.",
  alternates: {
    canonical: "https://www.tilbudjagt.dk/rabatkoder",
    languages: languageAlternates("/rabatkoder"),
  },
};

const COPY: Record<Locale, {
  navCoupons: string;
  navStores: string;
  navGuides: string;
  navContact: string;
  vip: string;
  eyebrow: string;
  title: string;
  intro: string;
  couponGuide: string;
  updated: string;
  disclosure: string;
  couponsTitle: string;
  validUntil: string;
  useCode: (store: string) => string;
  dealsTitle: string;
  dealsNote: string;
  seeDeal: string;
  ctaTitle: string;
  ctaText: string;
  seeAllStores: string;
  footer: string;
  footerLinks: string;
  itemListName: string;
}> = {
  da: {
    navCoupons: "Rabatkoder",
    navStores: "Butikker",
    navGuides: "Guides",
    navContact: "Kontakt",
    vip: "Tilbudsbrev",
    eyebrow: "RABATKODER",
    title: "Rabatkoder og tjekkede tilbud",
    intro:
      "Vi viser kun en partnerrabatkode, når vi har bekræftet den i butikkens partnerprogram inden for de seneste 7 dage; koder, vi ikke kan bekræfte, trækker vi ud. Længere nede finder du også et udvalg af nedsatte produkter med dato for pristjek. Priserne kommer direkte fra butikkernes produktfeeds og kan ændre sig, så tjek altid den endelige pris hos butikken.",
    couponGuide: "Sådan bruger du en rabatkode",
    updated: `Opdateret ${COUPONS_PAGE_UPDATED}`,
    disclosure:
      "Partnerlinks: Vi kan modtage provision, når du handler via vores links. Det koster ikke ekstra for dig. Før dit cookievalg vises de som »Direkte link« uden sporing.",
    couponsTitle: "Rabatkoder",
    validUntil: "Gyldig til",
    useCode: (store) => `Brug koden hos ${store}`,
    dealsTitle: "Tjekkede tilbud fra partnerbutikker",
    dealsNote:
      "Udvalgte nedsatte produkter fra de seneste produktfeeds. Hvert kort viser datoen for pristjek; lagerstatus og pris bekræftes hos butikken.",
    seeDeal: "Se tilbud",
    ctaTitle: "Flere butikker, flere tilbud",
    ctaText: "Se butikkerne, hvor vi har et fungerende partnerlink. Vi dækker ikke alle danske butikker.",
    seeAllStores: "Se alle butikker",
    footer:
      "Rabatkoder og priser er indsamlet fra butikkernes egne feeds og kan ændre sig.",
    footerLinks: "Footer links",
    itemListName: "Rabatkoder og tilbud på TilbudJagt.dk",
  },
    };

export default function RabatkoderPage({ lang = "da" }: { lang?: Locale }) {
  const dealList = getActiveDeals();
  const dealsChecked = formatDealCheckedAt(DEALS_META.checkedAt);
  const t = COPY[lang];
  const home = localePath(lang, "/");
  const stores = `${home}#butikker`;
  const guides = localePath(lang, "/guides");
  const formatter = new Intl.NumberFormat(
    "da-DK",
    { style: "currency", currency: "DKK", maximumFractionDigits: 0 },
  );
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: t.itemListName,
    numberOfItems: dealList.length,
    itemListElement: dealList.map((deal, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: deal.title,
      url: deal.url,
    })),
  };

  return (
    <main lang={lang} dir={"ltr"}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }}
      />
      <SiteHeader />
      <section className="wrap deals-hero">
        <span className="eyebrow muted"><TicketPercent size={14} /> {t.eyebrow}</span>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <p className="affiliate-note">{t.disclosure}</p>
        <p className="deals-updated">
          <RefreshCw size={13} /> {t.updated}
        </p>
        <a className="text-link" href={localePath(lang, "/guides/saadan-bruger-du-en-rabatkode")}>
          {t.couponGuide} <ArrowRight size={15} />
        </a>
      </section>
      <section className="wrap deals-section">
        <h2>{t.couponsTitle}</h2>
        <CouponDirectory lang={lang} />
      </section>
      <section className="wrap deals-section">
        <h2>{t.dealsTitle}</h2>
        <p className="deals-note">{t.dealsNote}</p>
        <p className="deals-note">Priserne er tjekket {dealsChecked}.</p>
        <div className="deal-grid">
          {dealList.map((deal) => (
            <article className="deal-card" key={`${deal.storeSlug}-${deal.title}-${deal.price}`}>
              <a
                className="deal-image"
                href={deal.url}
                target="_blank"
                rel="sponsored nofollow noopener" data-affiliate="1"
                aria-label={`${t.seeDeal}: ${deal.title} – ${deal.store} -${deal.discount}%`}
              >
                <span className="sr-only">Reklamelink</span>
                <img src={deal.image} alt="" loading="lazy" width={640} height={640} />
                <span className="deal-badge">-{deal.discount}%</span>
              </a>
              <div className="deal-body">
                <span className="deal-store">{deal.store}</span>
                <time className="deal-checked" dateTime={deal.checkedAt}>
                  Tjekket {formatDealCheckedAt(deal.checkedAt)}
                </time>
                <h3>{deal.title}</h3>
                <div className="deal-prices">
                  <strong>{formatter.format(deal.price)}</strong>
                  <s>{formatter.format(deal.oldPrice)}</s>
                </div>
                <a
                  className="text-link tj-affiliate-cta"
                  href={deal.url}
                  target="_blank"
                  rel="sponsored nofollow noopener" data-affiliate="1"
                >
                  {t.seeDeal} <ArrowRight size={15} />
                <span className="tj-reklamelink">Reklamelink</span></a>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="wrap guides-cta">
        <div>
          <h2>{t.ctaTitle}</h2>
          <p>{t.ctaText}</p>
        </div>
        <a className="partner-cta" href={stores}>{t.seeAllStores} <ArrowRight size={16} /></a>
      </section>
      <SiteFooter />
    </main>
  );
}
