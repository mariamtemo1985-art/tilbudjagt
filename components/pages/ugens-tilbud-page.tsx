import type { Metadata } from "next";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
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
  getDealsBySaving,
  dealReason,
} from "@/lib/deals";

const SITE = "https://www.tilbudjagt.dk";
const PAGE_PATH = "/ugens-tilbud";

export const metadata: Metadata = {
  title: "Ugens tilbud – friske tilbud med pristjek",
  description:
    "Ugens friske tilbud fra danske partnerbutikker med pristjek. De største besparelser vises først; varianter af samme vare er spredt.",
  alternates: {
    canonical: `${SITE}${PAGE_PATH}`,
  },
  openGraph: {
    type: "website",
    locale: "da_DK",
    title: "Ugens tilbud – friske tilbud med pristjek | TilbudJagt.dk",
    description:
      "Alle friske tilbud fra godkendte partnere. De største besparelser vises først, og farvevarianter af samme vare står ikke ved siden af hinanden. Se pris, besparelse og pristjekdato – og tjek altid den endelige pris hos butikken.",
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

// Round 23: «Uge 53» alone was ambiguous at New Year; the ISO week year is
// shown next to the number (uge 53 hører til 2026, uge 1 til 2027).
export function getIsoWeekYear(date: Date): { week: number; year: number } {
  const current = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()),
  );
  const day = current.getUTCDay() || 7;
  current.setUTCDate(current.getUTCDate() + 4 - day);
  const year = current.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  return {
    week: Math.ceil(
      ((current.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
    ),
    year,
  };
}

const faq = [
  {
    question: "Hvordan vælger I ugens tilbud?",
    answer:
      "Vi viser alle friske produkter og starter med den største besparelse i kroner mod feedets førpris. For at gøre listen lettere at læse står farvevarianter af samme vare ikke ved siden af hinanden, så et tilbud lige efter kan have en mindre besparelse end det forrige. Vi skærer ikke listen ned til et fast antal og udelader ikke butikker; vi gentjekker ikke lager eller slutpris.",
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
  // The week label follows the real calendar, not the last feed read: after a
  // missed scheduled refresh the page must not look like it belongs to last week.
  const isoWeek = getIsoWeekYear(new Date());
  const weekLabel = `uge ${isoWeek.week}, ${isoWeek.year}`;
  const updated = formatDealCheckedAt(DEALS_META.checkedAt);
  const latestRead = DEALS_META.checkedAt ? new Date(DEALS_META.checkedAt) : null;
  const latestReadIsFresh = latestRead
    ? Date.now() - latestRead.getTime() >= 0 && Date.now() - latestRead.getTime() <= 48 * 60 * 60 * 1000
    : false;
  const formatter = new Intl.NumberFormat("da-DK", {
    style: "currency",
    currency: "DKK",
    maximumFractionDigits: 0,
  });
  const deals = getDealsBySaving();
  const hasFreshDeals = deals.length > 0;

  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Ugens tilbud – ${weekLabel}`,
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

      <SiteHeader />

      <section className="wrap deals-hero">
        <span className="eyebrow muted">
          <CalendarDays size={14} /> UGENS TILBUD · {weekLabel.toLocaleUpperCase("da-DK")}
        </span>
        <h1>
          {deals.length > 0
            ? `Ugens tilbud: ${deals.length} friske tilbud`
            : "Ugens tilbud"}
        </h1>
        <p>Her ser du alle friske tilbud fra partnerbutikkernes feedudlæsninger, De største besparelser vises først. Farvevarianter af samme vare står ikke ved siden af hinanden, så et tilbud lige efter kan have en mindre besparelse end det forrige. Vi viser ikke et fast antal, og ingen butik er udeladt. Feedets førpris og den viste læsetid kan ændres hos butikken; lager og fragt er ikke bekræftet af os.</p>
        <p className="deals-updated" data-weekly-status={hasFreshDeals ? "fresh" : "stale"}>
          <span className="nowrap"><RefreshCw size={13} />{" "}
          {hasFreshDeals
            ? `Priserne tjekket ${updated}`
            : latestReadIsFresh
              ? `Ingen friske pristjek lige nu`
              : `Ingen friske pristjek lige nu – seneste læsning var ${updated}, den vises ikke som aktuel`}</span>{" "}
          · {weekLabel.charAt(0).toLocaleUpperCase("da-DK")}{weekLabel.slice(1)} ·{" "}
          <span>
            Vi kan modtage provision, når du handler via et partnerlink. Din
            pris ændres ikke.
          </span>
        </p>
        <a className="text-link" href="/guides">
          Se vores guides til smartere indkøb <ArrowRight size={15} />
        </a>
      </section>

      <section className="wrap deals-section" aria-labelledby="weekly-deals-title">
        <div className="deals-heading">
          <div>
            <span className="eyebrow muted">
              <CheckCircle2 size={14} /> {deals.length} FRISKE TILBUD
            </span>
            <h2 id="weekly-deals-title">Ugens friske tilbud</h2>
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
                rel="sponsored nofollow noopener noreferrer" data-affiliate="1"
                aria-label={`Se tilbud: ${deal.title} – ${deal.store} -${deal.discount}%`}
              >
                <span className="tj-reklamelink">Reklamelink</span>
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
                <time className="deal-checked" {...{ datetime: deal.checkedAt }}>
                  Tjekket {formatDealCheckedAt(deal.checkedAt)}
                </time>
                <h3>{deal.title}</h3>
                <div className="deal-prices">
                  <strong>{formatter.format(deal.price)}</strong>
                  <span className="deal-old-price">Feedets førpris <s>{formatter.format(deal.oldPrice)}</s></span><span className="deal-saving">Spar {formatter.format(deal.oldPrice - deal.price)} mod feedets førpris</span>
                </div>
                {dealReason(deal) ? <p className="deal-reason">{dealReason(deal)}</p> : null}
                <p className="deal-stock">Lager: kontroller hos butikken.</p>
                <a
                  className="text-link tj-affiliate-cta"
                  href={deal.url}
                  target="_blank"
                  rel="sponsored nofollow noopener noreferrer" data-affiliate="1"
                >
                  Se tilbud hos {deal.store} <ArrowRight size={15} />
                <span className="tj-reklamelink">Reklamelink</span></a>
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
        <ul className="criteria-list">
          <li>Vi læser pris, lagerfelt og førpris fra butikkernes feeds. Tiden på kortet er feedudlæsningstiden, ikke en ny kontrol i butikken.</li>
          <li>Feedets førpris skal være mindst 80 kr.; rabatten skal være 12–80 %. Vi opfinder ingen førpriser.</li>
          <li>Vi starter med den højeste besparelse i kroner, ikke den højeste rabatprocent. Ved lige besparelse vægter vi rabatten. Farvevarianter af samme vare står ikke ved siden af hinanden, så et tilbud lige efter kan have en mindre besparelse end det forrige. Vi anvender ingen prispulje eller sport-/modetest. Hvis kategorien mangler i feedet, tilskriver vi den ikke efter gæt.</li>
          <li>Listen er ikke afkortet og har ingen grænse for, hvor mange tilbud samme butik kan have. Mangler kategorien i feedet, opfinder vi den ikke.</li>
          <li>Hvert kort viser den faktiske besparelse i kroner, pristjekdato og butikkens navn. Lager og slutpris skal bekræftes hos butikken.</li>
        </ul>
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
          opdaterer listen med nye tilbud, når butikkernes data ændrer sig. Har du et bestemt produkt i tankerne, kan du søge i vores{" "}
          <a href="/#prissammenligning">prissammenligning</a> eller se{" "}
          <a href="/butikker">butiksoversigten</a> for flere butikker og deres aktuelle tilbud.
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

      <SiteFooter />
    </main>
  );
}
