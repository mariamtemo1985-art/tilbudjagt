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
      "Reklamelinks: Vi kan modtage provision, når du handler via vores links. Det koster ikke ekstra for dig.",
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
  en: {
    navCoupons: "Coupon codes",
    navStores: "Stores",
    navGuides: "Guides",
    navContact: "Contact",
    vip: "Newsletter",
    eyebrow: "COUPON CODES",
    title: "Coupon codes and current deals",
    intro:
      "We only show a partner coupon code when we have confirmed it in the store's partner program within the last 7 days; codes we cannot confirm are withdrawn. Below you also find a selection of discounted products. Prices come directly from the stores’ product feeds and can change, so always check the final price with the store.",
    couponGuide: "How to use a coupon code",
    updated: `Opdateret ${COUPONS_PAGE_UPDATED}`,
    disclosure:
      "Affiliate links: We may receive a commission when you shop through our links. It costs you nothing extra.",
    couponsTitle: "Coupon codes",
    validUntil: "Valid until",
    useCode: (store) => `Use the code at ${store}`,
    dealsTitle: "Current deals from partner stores",
    dealsNote:
      "Selected discounted products from recent product feeds. Stock and price are confirmed with the store.",
    seeDeal: "See deal",
    ctaTitle: "More stores, more deals",
    ctaText: "See the stores where we have a working partner link. We do not cover every Danish store.",
    seeAllStores: "See all stores",
    footer:
      "Coupon codes and prices are collected from the stores’ own feeds and can change.",
    footerLinks: "Footer links",
    itemListName: "Coupon codes and deals on TilbudJagt.dk",
  },
  ar: {
    navCoupons: "أكواد الخصم",
    navStores: "المتاجر",
    navGuides: "الأدلة",
    navContact: "اتصل بنا",
    vip: "النشرة البريدية",
    eyebrow: "أكواد الخصم",
    title: "أكواد الخصم والعروض الحالية",
    intro:
      "لا نعرض أي كود خصم من المتاجر الشريكة إلا بعد تأكيده في برنامج الشراكة خلال آخر 7 أيام؛ والأكواد التي لا يمكن تأكيدها تُسحب. وستجد أدناه أيضاً مجموعة مختارة من المنتجات المخفّضة. تأتي الأسعار مباشرة من مصادر المتاجر وقد تتغير، لذا تحقق دائمًا من السعر النهائي عند المتجر.",
    couponGuide: "كيف تستخدم كود الخصم",
    updated: `Opdateret ${COUPONS_PAGE_UPDATED}`,
    disclosure:
      "روابط تسويق بالعمولة: قد نحصل على عمولة عندما تتسوق عبر روابطنا. لا يكلفك ذلك أي مبلغ إضافي.",
    couponsTitle: "أكواد الخصم",
    validUntil: "صالح حتى",
    useCode: (store) => `استخدم الكود لدى ${store}`,
    dealsTitle: "عروض حالية من المتاجر الشريكة",
    dealsNote:
      "منتجات مخفّضة مختارة من أحدث مصادر المنتجات. يتم تأكيد التوفر والسعر عند المتجر.",
    seeDeal: "شاهد العرض",
    ctaTitle: "متاجر أكثر وعروض أكثر",
    ctaText: "شاهدي المتاجر التي لدينا رابط شريك فعّال معها. لا نغطي جميع المتاجر الدنماركية.",
    seeAllStores: "شاهد كل المتاجر",
    footer:
      "تم جمع أكواد الخصم والأسعار من مصادر المتاجر نفسها وقد تتغير.",
    footerLinks: "روابط الفوتر",
    itemListName: "أكواد الخصم والعروض على TilbudJagt.dk",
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
    lang === "da" ? "da-DK" : lang === "ar" ? "ar-DK" : "en-DK",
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
    <main lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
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
