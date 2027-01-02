"use client";

import { useRef, useState, type FormEvent } from "react";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import CookieSettingsLink from "@/components/cookie-settings-link";
import {
  ArrowRight, Bell, BookOpen, Check, ShieldCheck,
  Menu, Tag, X, Zap,
} from "lucide-react";
import { STORES, getStoreCategoryLabel } from "@/lib/stores";
import { dealReason, formatDealCheckedAt, type DealCard } from "@/lib/deals";
import StoreLogo from "@/components/store-logo";
import GuideHighlights from "@/components/pages/guide-highlights";
import PriceCompare from "@/components/pages/price-compare";
import type { CrossComparison, UnitComparison } from "@/lib/price-comparisons";

type LatestGuide = { slug: string; kicker: string; title: string; date: string };

type Language = "da";

const copy = {
  da: {
    tagline: "Jagten på gode tilbud starter her",
    search: "Søg butik, fx Netto, Elgiganten, JYSK…",
    categories: "Kategorier", storesTitle: "Butikker i oversigten",
    allStores: "Se alle butikker", safe: "Trygge og tydelige links",
    hero: "De stærke tilbud. Samlet ét sted.",
    heroText: "Find butikker og tilbud i Danmark. Vi viser kun priser, når de kommer fra butikken selv.",
    explore: "Se butikker", hot: "Sådan virker det",
    howTitle: "Sådan virker TilbudJagt",
    howText: "Vi samler butikker og godkendte partnere. Når en butik deler sine priser med os, viser vi dem – ellers linker vi direkte uden at gætte.",
    partnerTitle: "Udvalgt partner", partnerText: "Bazta DK er vores udvalgte partner. Se alle godkendte partnere nedenfor.",
    partnerCta: "Besøg Bazta",
    partnerDisclosure: "Links kan give os provision. Din pris ændres ikke.",
    vipTitle: "Tilbudsbrevet", vipText: "Få tilbud, rabatkoder og guides i din indbakke.",
    vipList: ["Udvalgte tilbud fra danske butikker", "Rabatkoder og praktiske guides", "Afmeld via linket i hver mail"],
    close: "Luk", login: "Log ind", account: "Opret konto",
    footer: "TilbudJagt gør det lettere at finde butikker og tilbud. Tjek altid pris og vilkår hos butikken.",
    partnerLabel: "Godkendt partner", directoryLabel: "Direkte link",
    noOffers: "Ingen verificerede tilbud endnu – vi viser dem, når butikken deler sine data.",
    eyebrow: "DANMARKS BUTIKSOVERSIGT",
    storesEyebrow: "BUTIKKER", partnerEyebrow: "PARTNER",
    visit: "Besøg", storeInfo: "Butiksinfo", newTab: "åbner butikkens hjemmeside i ny fane",
    navProducts: "Produkter", navGuides: "Guides", navAbout: "Om os", navContact: "Kontakt",
    menu: "Menu", language: "Sprog", footerAria: "Footerlinks",
    vipWaitlistTitle: "Tilmeld tilbudsbrevet",
    vipWaitlistText: "Skriv din e-mailadresse. Ingen konto og ingen betaling.",
    vipFrequency: "Vi sender med jævne mellemrum – ikke dagligt. Afmeld når som helst via linket i hver mail.",
    emailLabel: "E-mail", emailPlaceholder: "Din e-mailadresse",
    consent: "Jeg accepterer at modtage TilbudJagts tilbudsbrev. Tilmeldingen er gratis; afmelding sker via linket i hver mail.",
    submit: "Tilmeld", sending: "Sender…", success: "Tak. Din e-mail er gemt til tilbudsbrevet. Velkomstmailen indeholder afmeldingslinket.", already: "Du er allerede tilmeldt tilbudsbrevet.", error: "Kunne ikke sende endnu. Prøv igen senere.",
    vipEyebrow: "TILBUDSBREV", vipCta: "Tilmeld", vipPrice: "Ingen betaling", perMonth: "",
    vipModalNote: "Ingen konto kræves. Afmeld via linket i hver mail.",
    footerProducts: "Produkter", footerStores: "Butikker", footerGuides: "Guides", footerAbout: "Om os",
    footerAds: "Annoncering", footerContact: "Kontakt", footerPrivacy: "Privatlivspolitik",
    footerTerms: "Vilkår", footerCookies: "Cookies",
    homeEyebrow: "REDAKTIONEL GUIDE",
    homeTitle: "Find et bedre tilbud – ikke bare en lavere pris.",
    homeText: "Dansk redaktionel guide til tilbud, priser og smartere indkøb.",
    homePrimary: "Læs vores guides",
    homeSecondary: "Se butikker",
    homeTrust: ["Dansk redaktionelt fokus", "Tydelig reklamemærkning", "Ingen opdigtede priser"],
    methodEyebrow: "SÅDAN VURDERER VI",
    methodTitle: "Sådan vurderer vi et tilbud",
    methodIntro: "Pris, vilkår og butikkens egne oplysninger – før vi kalder noget et godt tilbud.",
    methodSteps: [
      { title: "1. Sammenlign prisen", text: "Førpris, enhedspris og dagens pris." },
      { title: "2. Læs vilkårene", text: "Levering, lager, retur og garanti." },
      { title: "3. Kontrollér butikken", text: "Butikkens egne oplysninger – og om linket giver provision." },
      { title: "4. Køb med overblik", text: "Brug en liste – lad et dårligt tilbud gå." },
    ],
    methodLink: "Læs vores redaktionelle principper",
    homeStoresTitle: "Udvalgte butikker",
    homeStoresText: "Partner = aftale og mulig provision. Direkte link = ingen aftale.",
    homeStoresAll: "Se alle butikker",
    partnerBadge: "Partner",
    directBadge: "Direkte link",
    weeklyEyebrow: "UGENS TILBUD",
    weeklyTitle: "Udvalgte tilbud",
    weeklyText: "Friske pristjek fra partnerbutikkernes egne feeds.",
    weeklyAll: "Se ugens tilbud",
    weeklyVisit: "Se tilbud",
    weeklyNote: "Priserne kan ændre sig. Tjek slutpris og lager hos butikken.",
    editorialEyebrow: "OM REDAKTIONEN",
    editorialTitle: "Vi forklarer, hvad du skal tjekke – før du køber.",
    editorialText: "TilbudJagt samler ikke bare links. Vi skriver guides om priser, retur, levering og de faldgruber, der gør et tilbud mindre godt, end det ser ud.",
    editorialByline: "Ansvarlig redaktør: Mariam",
    editorialLink: "Læs om vores arbejde",
    editorialPoints: ["Vi skriver selv vores guides", "Vi viser dato og ansvarlig udgiver", "Vi retter fejl, når vi opdager dem"],
  },
    } as const;

const HOME_STORE_SLUGS = [
  "power",
  "elgiganten",
  "proshop",
  "matas",
  "jysk",
  "netto",
  "boozt",
  "sephora",
  "topsko",
  "dyson",
  "global-urban-jewelry",
  "gucca",
];
const homeStores = HOME_STORE_SLUGS.map((slug) =>
  STORES.find((store) => store.slug === slug),
).filter((store): store is (typeof STORES)[number] => Boolean(store));
function formatDealDate(value: string) {
  return new Intl.DateTimeFormat("da-DK", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Copenhagen",
  }).format(new Date(value));
}

export default function HomePage({
  weeklyDeals,
  comparisons,
  latestGuides,
  directoryCount = 0,
  feedStoreCount = 0,
}: {
  weeklyDeals: DealCard[];
  directoryCount?: number;
  feedStoreCount?: number;
  comparisons: { cross: CrossComparison[]; unit: UnitComparison[] };
  latestGuides: LatestGuide[];
}) {
  const lang: Language = "da";
  const [menuOpen, setMenuOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterConsent, setNewsletterConsent] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState("");
  const [newsletterSubmitting, setNewsletterSubmitting] = useState(false);
  const newsletterSubmittingRef = useRef(false);
  const t = copy[lang];
  const localHref = (path: string) => path;

  const joinVipWaitlist = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newsletterSubmittingRef.current) return;
    newsletterSubmittingRef.current = true;
    setNewsletterSubmitting(true);
    setNewsletterStatus(copy[lang].sending);
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newsletterEmail, consent: newsletterConsent }),
      });
      const data = await response.json().catch(() => null);
      setNewsletterStatus(
        response.ok
          ? data?.alreadySubscribed
            ? copy[lang].already
            : copy[lang].success
          : data?.subscriptionSaved ? "Tilmeldingen er gemt, men velkomstmailen kunne ikke sendes. Kontakt support@tilbudjagt.dk for afmelding." : copy[lang].error,
      );
      if (response.ok) setNewsletterEmail("");
    } catch {
      setNewsletterStatus(copy[lang].error);
    } finally {
      newsletterSubmittingRef.current = false;
      setNewsletterSubmitting(false);
    }
  };

  return (
    <main lang={lang} data-no-translate>
      <div className="top-strip">
        <span><Zap size={14} /> {t.tagline}</span>
        <span><ShieldCheck size={14} /> {t.safe}</span>
      </div>
      <SiteHeader />

      <section className="home-editorial" aria-labelledby="home-title">
        <div className="wrap home-editorial-inner">
          <div>
            <span className="eyebrow">
              <BookOpen size={14} /> {t.homeEyebrow}
            </span>
            <h1 id="home-title">{t.homeTitle}</h1>
            <p>{t.homeText}</p>
            <div className="home-editorial-actions">
              <a className="partner-cta" href={localHref("/guides")}>
                {t.homePrimary} <ArrowRight size={16} />
              </a>
              <a className="text-link" href="#butikker">
                {t.homeSecondary} <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <PriceCompare cross={comparisons.cross} unit={comparisons.unit} directoryCount={directoryCount} feedStoreCount={feedStoreCount} />

      <GuideHighlights lang={lang} guides={latestGuides} />

      <section className="wrap home-method" aria-labelledby="home-method-title">
        <div className="section-title">
          <div>
            <p className="eyebrow">{t.methodEyebrow}</p>
            <h2 id="home-method-title">{t.methodTitle}</h2>
          </div>
        </div>
        <div className="home-method-grid">
          {t.methodSteps.map((step) => (
            <div className="home-method-card" key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
        <a className="text-link" href="/redaktion">
          {t.methodLink} <ArrowRight size={14} />
        </a>
      </section>

      <div id="butikker">
        <section className="wrap home-stores" aria-labelledby="home-stores-title">
          <div className="section-title">
            <div>
              <p className="eyebrow">{t.storesEyebrow}</p>
              <h2 id="home-stores-title">{t.homeStoresTitle}</h2>
              <p className="home-stores-intro">{t.homeStoresText}</p>
            </div>
            <a className="text-link" href={localHref("/butikker")}>
              {t.homeStoresAll} <ArrowRight size={14} />
            </a>
          </div>
          <div className="home-store-grid">
            {homeStores.map((store) => (
              <a
                className="home-store-card"
                href={localHref(`/butikker/${store.slug}`)}
                key={store.slug}
              >
                <StoreLogo slug={store.slug} name={store.name} large />
                <strong>{store.name}</strong>
                <small>{getStoreCategoryLabel(store, lang)}</small>
                <span
                  className={
                    store.status === "partner"
                      ? "status-badge partner"
                      : "status-badge directory"
                  }
                >
                  {store.status === "partner" ? t.partnerBadge : t.directBadge}
                </span>
              </a>
            ))}
          </div>
        </section>
      </div>

      <section
        className="wrap home-weekly"
        id="ugens-tilbud"
        aria-labelledby="home-weekly-title"
      >
        <div className="section-title">
          <div>
            <p className="eyebrow">{t.weeklyEyebrow}</p>
            <h2 id="home-weekly-title">{t.weeklyTitle}</h2>
            <p className="home-weekly-intro">{t.weeklyText}</p>
          </div>
          <a className="text-link" href="/ugens-tilbud">
            {t.weeklyAll} <ArrowRight size={14} />
          </a>
        </div>
        <p className="affiliate-note">{t.partnerDisclosure}</p>
        {weeklyDeals.length > 0 ? (
        <div className="home-weekly-grid">
          {weeklyDeals.map((deal) => {
            const title = deal.title;
            const numberFormat = new Intl.NumberFormat("da-DK", {
              style: "currency",
              currency: "DKK",
              maximumFractionDigits: 0,
            });
            return (
              <article
                className="home-weekly-card"
                key={`${deal.storeSlug}-${deal.title}`}
              >
                <a
                  className="home-weekly-image"
                  href={deal.url}
                  target="_blank"
                  rel="sponsored nofollow noopener noreferrer" data-affiliate="1"
                  aria-label={`${title} – ${deal.store}`}
                >
                  <span className="sr-only">Reklamelink</span>
                  <img
                    src={deal.image}
                    alt={title}
                    width={320}
                    height={320}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="home-weekly-badge" dir="ltr" aria-hidden="true">
                    -{deal.discount}%
                  </span>
                </a>
                <div className="home-weekly-body">
                  <span className="home-weekly-store" translate="no">
                    {deal.store}
                  </span>
                  <time className="deal-checked" {...{ datetime: deal.checkedAt }}>
                    Tjekket {formatDealCheckedAt(deal.checkedAt)}
                  </time>
                  <h3 translate="no">{title}</h3>
                  <div className="home-weekly-prices">
                    <strong>{numberFormat.format(deal.price)}</strong>
                    <span className="deal-old-price">Feedets førpris <s>{numberFormat.format(deal.oldPrice)}</s></span><span className="deal-saving">Spar {numberFormat.format(deal.oldPrice - deal.price)} mod feedets førpris</span>
                  </div>
                  {dealReason(deal) ? <p className="deal-reason">{dealReason(deal)}</p> : null}
                  <a
                    className="home-weekly-link tj-affiliate-cta"
                    href={deal.url}
                    target="_blank"
                    rel="sponsored nofollow noopener noreferrer" data-affiliate="1"
                  >
                    {t.weeklyVisit} <ArrowRight size={13} />
                  <span className="tj-reklamelink">Reklamelink</span></a>
                </div>
              </article>
            );
          })}
        </div>
        ) : (
          <p className="home-weekly-empty">
            Vi viser først en pris, når butikken har bekræftet den. Se
            butikkerne imens.
          </p>
        )}
        <p className="home-weekly-note">
          {weeklyDeals.length > 0
            ? `Priserne er tjekket ${formatDealDate(weeklyDeals[0].checkedAt)}. `
            : "Der er ingen friske pristjek lige nu. "}
          {t.weeklyNote}
        </p>
      </section>

      <section
        className="wrap home-newsletter"
        id="vip"
        aria-labelledby="home-newsletter-title"
      >
        <div className="home-newsletter-copy">
          <span className="eyebrow">{t.vipEyebrow}</span>
          <h2 id="home-newsletter-title">{t.vipTitle}</h2>
          <p>{t.vipText}</p>
        </div>
        <div className="home-newsletter-form">
          <h3>{t.vipWaitlistTitle}</h3>
          <p>{t.vipWaitlistText}</p>
          <form onSubmit={joinVipWaitlist}>
            <label className="home-newsletter-email-label" htmlFor="home-newsletter-email">{t.emailLabel}</label>
            <input
              id="home-newsletter-email"
              aria-label={t.emailLabel}
              type="email"
              value={newsletterEmail}
              onChange={(event) => setNewsletterEmail(event.target.value)}
              placeholder={t.emailPlaceholder}
              required
              disabled={newsletterSubmitting}
            />
            <label className="home-newsletter-consent">
              <input
                type="checkbox"
                checked={newsletterConsent}
                onChange={(event) => setNewsletterConsent(event.target.checked)}
                required
                disabled={newsletterSubmitting}
              />{" "}
              {t.consent}
            </label>
            <button type="submit" disabled={newsletterSubmitting}>
              {newsletterSubmitting ? t.sending : t.submit}
            </button>
            <small>{newsletterStatus}</small>
          </form>
          <p className="home-newsletter-note">{t.vipModalNote}</p>
          <p className="home-newsletter-note">
            {t.vipFrequency} <a href="/privacy">Privatlivspolitik</a>
          </p>
        </div>
      </section>

      <SiteFooter />

    </main>
  );
}
