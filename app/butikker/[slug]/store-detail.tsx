"use client";

import type { ReactNode } from "react";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import { ArrowLeft, ArrowRight, Store as StoreIcon, Tag } from "lucide-react";
import ShareStoreButton from "@/components/ShareStoreButton";
import StoreLogo from "@/components/store-logo";
import AdSlot from "@/components/AdSlot";
import StoreCoupons from "@/components/store-coupons";
import type { Coupon } from "@/lib/coupons";
import SiteNav from "@/components/site-nav";
import type { DealCard } from "@/lib/deals";
import { ABSENCE_ATTR, storeOfferAbsence } from "@/lib/store-offers.mjs";
import {
  getStoreCategoryLabel,
  type Store,
  isAffiliateLink,
} from "@/lib/stores";

type Language = "da" | "en" | "ar";

const copy = {
  da: {
    stores: "Butikker",
    about: "Om os",
    contact: "Kontakt",
    vip: "Tilbudsbrev",
    allStores: "Alle butikker",
    partner: "Godkendt partner",
    directory: "Direkte link",
    visitHint: "Klik her for at åbne butikkens hjemmeside:",
    visit: (name: string) => `Besøg ${name}`,
    share: "Del",
    shareCopied: "Kopieret",
    shareText: (name: string) => `Se ${name} på TilbudJagt.dk`,
    shareAria: (name: string) => `Del ${name}`,
    sharePrompt: "Kopiér linket:",
    partnerDisclosure: (name: string) =>
      `Reklamelink: TilbudJagt kan modtage provision, hvis du klikker på linket og handler hos ${name}. Din pris ændres ikke.`,
    directoryDisclosure: (name: string) =>
      `Direkte link uden provision: TilbudJagt har endnu ikke en godkendt partneraftale med ${name}. Linket går til butikkens egen hjemmeside.`,
    noOffersTitle: "Ingen verificerede tilbud endnu.",
    noOffersText:
      "Vi viser først priser og tilbud, når de kommer fra butikkens egne data eller et godkendt partnerfeed. Kontroller altid aktuelle priser hos butikken.",
    offersTitle: "Aktuelle tilbud",
    priceNote: "Kontroller altid prisen hos butikken.",
    partnerStatusTitle: "Partnerstatus og linkdetaljer",
    partnerStatusIntro:
      "Her kan du se, hvordan TilbudJagt linker til denne butik, og om vi modtager provision.",
    statusLabel: "Partneraftale",
    statusPartner: "Godkendt partneraftale",
    statusDirect: "Direkte link – ingen partneraftale",
    commissionLabel: "Provision til TilbudJagt",
    commissionPartner: "Mulig – TilbudJagt kan modtage en provision, hvis du køber via vores partnerlink. Din pris ændres ikke.",
    commissionNone: "Ingen – direkte link uden provision",
    linkTypeLabel: "Linktype",
    linkTypePartner: "Kommercielt partnerlink",
    linkTypeDirect: "Direkte link til butikkens egen side",
    trackingLabel: "Sporingsparameter",
    trackingPartner: "Ja, via partnerlink",
    trackingDirect: "Nej – TilbudJagt tilføjer ingen sporingsparameter",
    shipLabel: "Fragt og retur",
    shipValue: "Vi har ikke læst butikkens fragt- og returvilkår. Se dem i butikkens egne handelsbetingelser, før du køber.",
    shipSet: (d: string) => `– læst på butikkens egen side (set ${d}).`,
    checkedLabel: "Sidst kontrolleret",
    infoSetLabel: "Butiksinfo set",
    linkCheckedLabel: "Partnerlink tjekket",
    destinationLabel: "Destination",
    lastChecked: "Sidst tjekket",
    noWebsite: "Butikkens hjemmeside svarer ikke længere. Vi viser derfor kun de oplysninger, vi selv har set på butikkens egen side, og linker ikke til den.",
    byline: "Af Mariam, redaktør",
    advertising: "Annoncering",
    privacy: "Privatlivspolitik",
    language: "Sprog",
  },
  en: {
    stores: "Stores",
    about: "About us",
    contact: "Contact",
    vip: "Newsletter",
    allStores: "All stores",
    partner: "Approved partner",
    directory: "Direct link",
    visitHint: "Click here to open the store’s website:",
    visit: (name: string) => `Visit ${name}`,
    share: "Share",
    shareCopied: "Copied",
    shareText: (name: string) => `Check out ${name} on TilbudJagt.dk`,
    shareAria: (name: string) => `Share ${name}`,
    sharePrompt: "Copy link:",
    partnerDisclosure: (name: string) =>
      `Affiliate link: TilbudJagt may receive a commission if you click the link and buy from ${name}. Your price does not change.`,
    directoryDisclosure: (name: string) =>
      `Direct link without commission: TilbudJagt does not yet have an approved partner agreement with ${name}. The link goes to the store’s own website.`,
    noOffersTitle: "No verified offers yet.",
    noOffersText:
      "We only show prices and offers when they come from the store’s own data or an approved partner feed. Always check current prices with the store.",
    offersTitle: "Current offers",
    priceNote: "Always check the price with the store.",
    partnerStatusTitle: "Partner status and link details",
    partnerStatusIntro:
      "Here you can see how TilbudJagt links to this store and whether we receive a commission.",
    statusLabel: "Partner agreement",
    statusPartner: "Approved partner agreement",
    statusDirect: "Direct link – no partner agreement",
    commissionLabel: "Commission to TilbudJagt",
    commissionPartner: "Possible – TilbudJagt may receive a commission if you buy through our partner link. Your price does not change.",
    commissionNone: "None – direct link without commission",
    linkTypeLabel: "Link type",
    linkTypePartner: "Commercial partner link",
    linkTypeDirect: "Direct link to the store’s own website",
    trackingLabel: "Tracking parameter",
    trackingPartner: "Yes, through the partner link",
    trackingDirect: "No – TilbudJagt adds no tracking parameter",
    shipLabel: "Shipping and returns",
    shipValue: "We have not read the store's shipping and return terms. See them in the store's own terms before buying.",
    shipSet: (d: string) => `– as shown on the store's own site (read ${d}).`,
    checkedLabel: "Last checked",
    infoSetLabel: "Store info read",
    linkCheckedLabel: "Partner link checked",
    destinationLabel: "Destination",
    lastChecked: "Last checked",
    byline: "By the TilbudJagt editorial team",
    advertising: "Advertising",
    privacy: "Privacy policy",
    language: "Language",
  },
  ar: {
    stores: "المتاجر",
    about: "من نحن",
    contact: "اتصل بنا",
    vip: "النشرة البريدية",
    allStores: "كل المتاجر",
    partner: "شريك معتمد",
    directory: "رابط مباشر",
    visitHint: "اضغط هنا لفتح الموقع الرسمي للمتجر:",
    visit: (name: string) => `زيارة ${name}`,
    share: "شارك",
    shareCopied: "تم النسخ",
    shareText: (name: string) => `شاهدي ${name} على TilbudJagt.dk`,
    shareAria: (name: string) => `شارك متجر ${name}`,
    sharePrompt: "انسخ الرابط:",
    partnerDisclosure: (name: string) =>
      `رابط تسويق بالعمولة: قد تحصل TilbudJagt على عمولة إذا ضغطت على الرابط وأتممت شراءً لدى ${name}. السعر عليك لا يتغير.`,
    directoryDisclosure: (name: string) =>
      `رابط مباشر بدون عمولة: لا تملك TilbudJagt بعد اتفاقية شراكة معتمدة مع ${name}. ينقلك الرابط إلى الموقع الرسمي للمتجر.`,
    noOffersTitle: "لا توجد عروض مؤكدة بعد.",
    noOffersText:
      "نعرض الأسعار والعروض فقط عندما تأتي من بيانات المتجر نفسه أو من مصدر شركاء معتمد. تحقق دائمًا من السعر الحالي عند المتجر.",
    offersTitle: "العروض الحالية",
    priceNote: "تحقق دائمًا من السعر عند المتجر.",
    partnerStatusTitle: "حالة الشراكة وتفاصيل الرابط",
    partnerStatusIntro:
      "هنا يمكنك معرفة كيف يربط TilbudJagt إلى هذا المتجر وما إذا كان يحصل على عمولة.",
    statusLabel: "اتفاقية الشراكة",
    statusPartner: "اتفاقية شراكة معتمدة",
    statusDirect: "رابط مباشر – لا توجد اتفاقية شراكة",
    commissionLabel: "العمولة إلى TilbudJagt",
    commissionPartner: "ممكنة – قد تتلقى TilbudJagt عمولة إذا اشتريت عبر رابط الشراكة. السعر عليك لا يتغير.",
    commissionNone: "لا توجد – رابط مباشر بدون عمولة",
    linkTypeLabel: "نوع الرابط",
    linkTypePartner: "رابط تسويق بالعمولة",
    linkTypeDirect: "رابط مباشر إلى الموقع الرسمي للمتجر",
    trackingLabel: "معامل التتبع",
    trackingPartner: "نعم، عبر رابط الشراكة",
    trackingDirect: "لا – لا يضيف TilbudJagt أي معامل تتبع",
    shipLabel: "الشحن والاسترجاع",
    shipValue: "لم نقرأ شروط الشحن والاسترجاع لدى المتجر. راجعي شروط المتجر قبل الشراء.",
    shipSet: (d: string) => `– بحسب الموقع الرسمي للمتجر (قُرئ في ${d}).`,
    checkedLabel: "آخر تحقق",
    infoSetLabel: "قُرئت معلومات المتجر في",
    linkCheckedLabel: "تم فحص رابط الشراكة في",
    destinationLabel: "وجهة الرابط",
    lastChecked: "آخر تحقق",
    byline: "بقلم فريق تحرير TilbudJagt",
    advertising: "الإعلان",
    privacy: "سياسة الخصوصية",
    language: "اللغة",
  },
} as const;

function formatCheckedAt(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${day}.${month}.${date.getUTCFullYear()}`;
}

function formatIsoDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-");
  return `${d}.${m}.${y}`;
}

function formatDealDate(value: string) {
  return new Intl.DateTimeFormat("da-DK", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Copenhagen",
  }).format(new Date(value));
}

function linkHostname(value: string) {
  try {
    return new URL(value).hostname;
  } catch {
    return value;
  }
}

export default function StoreDetail({
  store,
  heading,
  storeDeals = [],
  storeCoupons = [],
  couponsCheckedAt,
  shipping,
  sourceVisited,
  children,
}: {
  store: Store;
  heading?: string;
  storeDeals?: DealCard[];
  storeCoupons?: Coupon[];
  couponsCheckedAt?: string;
  /** Shipping/return summary read on the store's own page (dated). */
  shipping?: { text: string; set: string };
  /** Latest date we visited the store's own page for the page content. */
  sourceVisited?: string;
  children?: ReactNode;
}) {
  const lang: Language = "da";
  const partner = isAffiliateLink(store);
  // Optional partner store without a dated deal and without an active coupon:
  // one factual absence paragraph, removed automatically when either returns.
  const absence = storeOfferAbsence({
    slug: store.slug,
    name: store.name,
    partner,
    hasDatedDeal: storeDeals.length > 0,
    hasActiveCoupon: storeCoupons.length > 0,
  });
  const href = partner ? store.affiliateUrl! : store.website;
  // Directory store whose own website no longer responds (Mæt & Modig, set 27 Dec 2026):
  // we keep the page but link nowhere and say so instead of pointing at a dead shop.
  const hasWebsite = Boolean(href);
  const t = copy[lang];
  const checked = formatCheckedAt(store.checkedAt);
  const visited = formatIsoDate(sourceVisited);
  const shippingSet = formatIsoDate(shipping?.set);
  const destination = linkHostname(href ?? "");
  const prefix = "";

  return (
    <main lang="da">
      <SiteHeader />
      <section className="wrap store-detail">
        <a className="text-link" href={`${prefix}/#butikker`}>
          <ArrowLeft size={16} /> {t.allStores}
        </a>
        <div className="store-detail-card">
          <StoreLogo slug={store.slug} name={store.name} large />
          <div>
            <span className="eyebrow muted">
              {getStoreCategoryLabel(store, lang)}
            </span>
            <h1>{heading ?? store.name}</h1>
            <p className="guide-updated">
              <a href="/redaktion">{t.byline}</a>
              {visited
                ? ` · ${t.infoSetLabel} ${visited}`
                : checked
                  ? ` · ${t.linkCheckedLabel} ${checked}`
                  : ""}
            </p>
            <span
              className={
                partner ? "status-badge partner" : "status-badge directory"
              }
            >
              {partner ? (
                <>
                  <Tag size={11} /> {t.partner}
                </>
              ) : (
                <>
                  <StoreIcon size={11} /> {t.directory}
                </>
              )}
            </span>
          </div>
        </div>
        <div className="store-detail-actions">
          <span className="visit-hint">{t.visitHint}</span>
          {!hasWebsite ? (
            <p className="visit-hint" data-no-website="1">{t.noWebsite}</p>
          ) : (
          <a
            className={partner ? "partner-cta" : "store-direct-cta"}
            href={href}
            target="_blank"
            rel={
              partner
                ? "sponsored nofollow noopener noreferrer"
                : "noopener noreferrer"
            }
          >
            {t.visit(store.name)} <ArrowRight size={16} />
          </a>
          )}
          <ShareStoreButton
            name={store.name}
            url={
              partner
                ? `https://www.tilbudjagt.dk/go/${store.slug}?uid=share`
                : `https://www.tilbudjagt.dk${prefix}/butikker/${store.slug}`
            }
            label={t.share}
            copiedLabel={t.shareCopied}
            copyPrompt={t.sharePrompt}
            text={t.shareText(store.name)}
            ariaLabel={t.shareAria(store.name)}
            className="store-share"
          />
          <p className="partner-disclosure">
            {partner
              ? t.partnerDisclosure(store.name)
              : t.directoryDisclosure(store.name)}
          </p>
        </div>
        <section className="partner-status" aria-labelledby="partner-status-title">
          <h2 id="partner-status-title">{t.partnerStatusTitle}</h2>
          <p>{t.partnerStatusIntro}</p>
          <div className="partner-status-table-wrap">
            <table>
              <tbody>
                <tr>
                  <th scope="row">{t.statusLabel}</th>
                  <td>
                    <span className={partner ? "status-pill partner" : "status-pill direct"}>
                      {partner ? t.statusPartner : t.statusDirect}
                    </span>
                  </td>
                </tr>
                <tr>
                  <th scope="row">{t.commissionLabel}</th>
                  <td>
                    {partner ? t.commissionPartner : t.commissionNone}
                  </td>
                </tr>
                <tr>
                  <th scope="row">{t.linkTypeLabel}</th>
                  <td>{partner ? t.linkTypePartner : t.linkTypeDirect}</td>
                </tr>
                <tr>
                  <th scope="row">{t.trackingLabel}</th>
                  <td>{partner ? t.trackingPartner : t.trackingDirect}</td>
                </tr>
                <tr>
                  <th scope="row">{t.shipLabel}</th>
                  <td>
                    {shipping && shippingSet ? (
                      <>
                        {shipping.text} {t.shipSet(shippingSet)}
                      </>
                    ) : (
                      t.shipValue
                    )}
                  </td>
                </tr>
                <tr>
                  <th scope="row">{t.destinationLabel}</th>
                  <td>
                    {hasWebsite ? (
                    <a
                      href={href}
                      target="_blank"
                      rel={partner ? "sponsored nofollow noopener noreferrer" : "noopener noreferrer"}
                      data-affiliate={partner ? "1" : undefined}
                      className="tj-affiliate-cta"
                    >
                      {destination}
                    {partner ? <span className="tj-reklamelink">Reklamelink</span> : null}</a>
                                      ) : (
                      <span data-no-website="1">Ingen aktivt link – butikkens hjemmeside svarer ikke.</span>
                    )}
                    </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        {storeDeals.length > 0 ? (
          <section className="store-deals-compact" aria-label={t.offersTitle}>
            <h2>{t.offersTitle}</h2>
            <ul>
              {storeDeals.map((deal) => {
                const title = deal.title;
                return (
                  <li key={`${deal.storeSlug}-${deal.title}`}>
                    <a
                      href={deal.url}
                      target="_blank"
                      rel="sponsored nofollow noopener noreferrer" data-affiliate="1"
                      className="store-deal-link tj-affiliate-cta"
                    >
                      <span className="store-deal-title">{title}</span>
                      <span className="store-deal-price">
                        {deal.price} kr. <s>{deal.oldPrice} kr.</s>
                      </span>
                      <span className="store-deal-discount">
                        -{deal.discount}%
                      </span>
                      <time
                        className="store-deal-checked"
                        dateTime={deal.checkedAt}
                      >
                        Tjekket {formatDealDate(deal.checkedAt)}
                      </time>
                    <span className="tj-reklamelink">Reklamelink</span></a>
                  </li>
                );
              })}
            </ul>
            <p className="store-deals-note">{t.priceNote}</p>
          </section>
        ) : absence ? (
          <section
            className="store-deals-compact"
            aria-label={t.offersTitle}
            {...{ [ABSENCE_ATTR]: absence.slug }}
          >
            <h2>{absence.title}</h2>
            <p className="store-deals-note">{absence.body}</p>
          </section>
        ) : (
          <section className="store-deals-compact" aria-label={t.offersTitle}>
            <h2>{t.offersTitle}</h2>
            <p className="store-deals-note">
              Der er ingen friske pristjek fra denne butik lige nu. Vi viser
              først en pris, når butikken har bekræftet den.
            </p>
          </section>
        )}
        {couponsCheckedAt && storeCoupons.length > 0 && (
          <StoreCoupons
            storeName={store.name}
            coupons={storeCoupons}
            checkedAt={couponsCheckedAt}
          />
        )}
        {children}
      </section>
      <div className="wrap">
        <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_STORE} />
      </div>
      <SiteFooter />
    </main>
  );
}
