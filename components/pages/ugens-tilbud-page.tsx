import type { Metadata } from "next";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Tag,
} from "lucide-react";
import CookieSettingsLink from "@/components/cookie-settings-link";
import SiteNav from "@/components/site-nav";
import {
  DEALS_META,
  formatDealCheckedAt,
  getFeaturedDeals,
} from "@/lib/deals";

const SITE = "https://www.tilbudjagt.dk";
const PAGE_PATH = "/ugens-tilbud";

export const metadata: Metadata = {
  title: "Ugens tilbud – udvalgte tilbud med pristjek",
  description:
    "Se ugens udvalgte tilbud fra danske partnerbutikker. Hvert pristjek er dateret, så du kan se, hvornår pris og lager sidst blev kontrolleret.",
  alternates: {
    canonical: `${SITE}${PAGE_PATH}`,
  },
  openGraph: {
    type: "website",
    locale: "da_DK",
    title: "Ugens tilbud – udvalgte tilbud med pristjek | TilbudJagt.dk",
    description:
      "Konkrete tilbud fra godkendte partnere, samlet ét sted. Se prisen, besparelsen og datoen for pristjek – og tjek altid den endelige pris hos butikken.",
    url: `${SITE}${PAGE_PATH}`,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "TilbudJagt.dk – ugens tilbud",
      },
    ],
  },
};

function getIsoWeek(date: Date): number {
  const current = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const day = current.getUTCDay() || 7;
  current.setUTCDate(current.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(current.getUTCFullYear(), 0, 1));
  return Math.ceil(
    ((current.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
}

const faq = [
  {
    question: "Hvordan vælger I ugens tilbud?",
    answer:
      "Vi tager udgangspunkt i de nyeste priser fra butikkernes egne produktfeeds og vælger et bredt udvalg med en tydelig besparelse. Vi prioriterer forskellige butikker og kategorier, så siden ikke blot viser de samme varer hver uge.",
  },
  {
    question: "Er priserne altid opdaterede?",
    answer:
      "Priserne kommer fra butikkernes feeds og kan ændre sig, efter vi har opdateret siden. Tjek derfor altid den endelige pris, lagerstatus og leveringsomkostning hos butikken, før du køber.",
  },
  {
    question: "Kan jeg kombinere ugens tilbud med en rabatkode?",
    answer:
      "Det afhænger af butikkens egne regler. Nogle butikker tillader rabatkoder sammen med nedsatte varer, mens andre ikke gør. Se butikkens vilkår, og prøv kun koden, hvis den er officiel og stadig gyldig.",
  },
  {
    question: "Hvorfor forsvinder et tilbud fra listen?",
    answer:
      "Et tilbud kan udgå, fordi varen bliver udsolgt, prisen ændres, eller kampagnen slutter. Vi fjerner ikke en vare, fordi den er populær; listen opdateres efter de data, butikkerne stiller til rådighed.",
  },
];

export default function UgensTilbudPage() {
  const now = new Date(DEALS_META.checkedAt);
  const week = getIsoWeek(now);
  const updated = formatDealCheckedAt(DEALS_META.checkedAt);
  const formatter = new Intl.NumberFormat("da-DK", {
    style: "currency",
    currency: "DKK",
    maximumFractionDigits: 0,
  });
  const deals = getFeaturedDeals(10);

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Ugens tilbud – uge ${week}`,
    numberOfItems: deals.length,
    itemListElement: deals.map((deal, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: deal.title,
      url: deal.url,
    })),
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <main lang="da" dir="ltr">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <header className="header wrap">
        <a className="brand" href="/">
          <span className="brand-mark"><Tag size={22} /></span>
          <span>Tilbud<span className="brand-accent">Jagt</span><small>.dk</small></span>
        </a>
        <SiteNav ariaLabel="Hovedmenu">
          <a href="/ugens-tilbud">Ugens tilbud</a>
          <a href="/rabatkoder">Rabatkoder</a>
          <a href="/butikker">Butikker</a>
          <a href="/guides">Guides</a>
        </SiteNav>
        <div className="header-actions">
          <a className="vip-btn" href="/vip">Tilbudsbrev</a>
        </div>
      </header>

      <section className="wrap deals-hero">
        <span className="eyebrow muted">
          <CalendarDays size={14} /> UGENS TILBUD · UGE {week}
        </span>
        <h1>
          {deals.length > 0
            ? `Ugens tilbud: ${deals.length} udvalgte tilbud`
            : "Ugens tilbud"}
        </h1>
        <p>
          Hver uge samler vi konkrete tilbud fra godkendte partnere og
          butikker i Danmark. Vi viser prisen, den tidligere pris og
          besparelsen, så du hurtigt kan vurdere, om tilbuddet er relevant for
          dig. Udvalget dækker både elektronik, bolig, mode, sport og
          hverdagsvarer – ikke kun de samme kategorier hver gang.
        </p>
        <p className="deals-updated">
          <RefreshCw size={13} /> Priserne tjekket {updated} · Uge {week} ·{" "}
          <span>
            Vi kan modtage provision, når du handler via et partnerlink. Din
            pris ændres ikke.
          </span>
        </p>
        <a className="text-link" href="/guides/levering-for-jul-2026">
          Planlægger du julegaver? Se leveringstider <ArrowRight size={15} />
        </a>
      </section>

      <section className="wrap deals-section" aria-labelledby="weekly-deals-title">
        <div className="deals-heading">
          <div>
            <span className="eyebrow muted">
              <CheckCircle2 size={14} /> {deals.length} UDVALGTE TILBUD
            </span>
            <h2 id="weekly-deals-title">Ugens udvalgte tilbud</h2>
          </div>
          <a className="text-link" href="/rabatkoder">
            Se alle tilbud og rabatkoder <ArrowRight size={15} />
          </a>
        </div>
        <p className="deals-note">
          Priserne er tjekket {updated} i butikkernes egne feeds. Lagerstatus,
          levering og den endelige pris bekræftes altid hos butikken.
        </p>
        {deals.length > 0 ? (
        <div className="deal-grid">
          {deals.map((deal, index) => (
            <article
              className="deal-card"
              id={`deal-${index + 1}`}
              key={`${deal.storeSlug}-${deal.title}-${deal.price}`}
            >
              <a
                className="deal-image"
                href={deal.url}
                target="_blank"
                rel="sponsored nofollow noopener noreferrer"
                aria-label={`Se tilbud: ${deal.title} – ${deal.store} -${deal.discount}%`}
              >
                <img
                  src={deal.image}
                  alt={deal.title}
                  loading={index < 2 ? "eager" : "lazy"}
                  width={640}
                  height={640}
                />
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
                  className="text-link"
                  href={deal.url}
                  target="_blank"
                  rel="sponsored nofollow noopener noreferrer"
                >
                  Se tilbud hos {deal.store} <ArrowRight size={15} />
                </a>
              </div>
            </article>
          ))}
        </div>
        ) : (
          <p className="deals-note">
            Der er ingen friske pristjek lige nu. Vi viser først en pris, når
            butikken har bekræftet den.
          </p>
        )}
      </section>

      <section className="wrap deals-section" aria-labelledby="how-we-pick-title">
        <span className="eyebrow muted">
          <ShieldCheck size={14} /> SÅDAN VÆLGER VI
        </span>
        <h2 id="how-we-pick-title">Sådan bliver ugens tilbud valgt</h2>
        <p>
          Vi starter med de nyeste priser fra butikkernes egne feeds. Derefter
          ser vi på besparelsen, varens relevans og om tilbuddet stadig er
          tilgængeligt. Vi fordeler bevidst tilbuddene på flere butikker og
          kategorier, så siden både er nyttig for dig, der leder efter et
          bestemt produkt, og for dig, der bare vil have et hurtigt overblik
          over ugens bedste priser.
        </p>
        <p>
          Vi opfinder ikke besparelser. Hvis en butik ikke leverer en
          pålidelig førpris eller et tydeligt tilbud, kommer varen ikke med i
          ugens liste. Alle links er markeret som reklamelinks, og du kan altid
          se butikkens navn, før du klikker videre. Når du åbner butikken,
          gælder butikkens egne priser, lagerstatus og leveringsvilkår.
        </p>
        <p>
          Vil du have flere detaljer om, hvordan du vurderer et tilbud, kan du
          læse vores guide{" "}
          <a href="/guides/gennemskue-et-godt-tilbud">Gennemskue et godt tilbud</a>
          . Den forklarer, hvorfor en stor procent ikke altid betyder den
          bedste samlede pris.
        </p>
      </section>

      <section className="wrap deals-section" aria-labelledby="weekly-use-title">
        <h2 id="weekly-use-title">Sådan bruger du ugens tilbud</h2>
        <p>
          Start med at sammenligne prisen i kortet med den pris, du kan se hos
          butikken. Kig derefter på levering, returret og eventuelle
          medlemspriser, før du beslutter dig. Hvis du vil bruge en rabatkode,
          så tjek først, om den må kombineres med en vare, der allerede er
          nedsat.
        </p>
        <p>
          Du kan gemme siden som bogmærke og vende tilbage senere på ugen. Vi
          opdaterer listen med nye tilbud, når butikkernes data ændrer sig. Har
          du et bestemt produkt i tankerne, kan du også søge i vores{" "}
          <a href="/butikker">butiksoversigt</a> eller gå direkte til{" "}
          <a href="/butikker">butiksoversigten</a> for at se flere butikker og
          deres aktuelle tilbud.
        </p>
      </section>

      <section className="wrap deals-section" aria-labelledby="weekly-faq-title">
        <h2 id="weekly-faq-title">Ofte stillede spørgsmål om ugens tilbud</h2>
        <div className="faq-list">
          {faq.map((item) => (
            <article key={item.question}>
              <h3>{item.question}</h3>
              <p>{item.answer}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap guides-cta">
        <div>
          <h2>Flere tilbud, flere butikker</h2>
          <p>
            Se alle aktuelle rabatkoder, eller find en bestemt butik og dens
            seneste tilbud.
          </p>
        </div>
        <a className="partner-cta" href="/rabatkoder">
          Se alle tilbud <ArrowRight size={16} />
        </a>
      </section>

      <footer className="footer">
        <div className="wrap footer-inner">
          <a className="brand footer-brand" href="/">
            <span className="brand-mark"><Tag size={20} /></span>
            <span>Tilbud<span className="brand-accent">Jagt</span><small>.dk</small></span>
          </a>
          <p>
            TilbudJagt samler butikker og tilbud. Tjek altid pris og vilkår hos
            butikken.
          </p>
          <nav aria-label="Footerlinks">
            <a href="/ugens-tilbud">Ugens tilbud</a> ·{" "}
            <a href="/rabatkoder">Rabatkoder</a> ·{" "}
            <a href="/butikker">Butikker</a> ·{" "}
            <a href="/guides">Guides</a> ·{" "}
            <a href="/about.html">Om os</a> ·{" "}
            <a href="/contact.html">Kontakt</a> ·{" "}
            <a href="/privacy.html">Privatlivspolitik</a> ·{" "}
            <a href="/vilkaar.html">Vilkår</a> ·{" "}
            <a href="/cookies.html">Cookies</a> · <CookieSettingsLink />
          </nav>
        <span>Ansvarlig redaktør: Mariam Sabri Temo</span>
        </div>
      </footer>
    </main>
  );
}
