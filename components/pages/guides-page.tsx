import type { Metadata } from "next";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import CookieSettingsLink from "@/components/cookie-settings-link";
import { isSeasonalPromotionActive, seasonalRank } from "@/lib/seasonal";
import { ArrowRight, BookOpen, Tag } from "lucide-react";
import { getPublishedGuides } from "@/lib/guides";
import { localizeGuide } from "@/lib/guides-i18n";
import {
  getGuideCover,
  getGuideFormatLabel,
  GUIDE_AUTHOR,
} from "@/lib/guide-presentation";
import SiteNav from "@/components/site-nav";
import { languageAlternates, localePath, type Locale } from "@/lib/i18n";
import GuidesListFilter, { type GuideListItem } from "@/components/guides-list-filter";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Guides – sådan vurderer du et tilbud",
  description:
    "Praktiske guides fra TilbudJagt: gennemskue falske tilbud, sammenligne dagligvarepriser, vurdere elektronik og forstå affiliate-links.",
  alternates: {
    canonical: "https://www.tilbudjagt.dk/guides",
    languages: languageAlternates("/guides"),
  },
};

const COPY: Record<Locale, {
  navStores: string;
  navGuides: string;
  navCoupons: string;
  navContact: string;
  vip: string;
  eyebrow: string;
  title: string;
  intro: string;
  countLabel: (count: number) => string;
  readGuide: string;
  readingTime: (minutes: number) => string;
  methodology: string;
  ctaTitle: string;
  ctaText: string;
  seeStores: string;
  footer: string;
  footerLinks: string;
}> = {
  da: {
    navStores: "Butikker",
    navGuides: "Guides",
    navCoupons: "Rabatkoder",
    navContact: "Kontakt",
    vip: "Tilbudsbrev",
    eyebrow: "GUIDES",
    title: "Bliv klogere på tilbud",
    intro:
      "Priser og tilbud opdateres fra butikkernes egne feeds, når vi har en godkendt aftale. Vores guides hjælper dig med at vurdere dem, før du køber.",
    countLabel: (count) => `${count} redaktionelle guides`,
    readGuide: "Læs guiden",
    readingTime: (minutes) => `${minutes} min. læsning`,
    methodology: "Sådan tjekker vi tilbud og butikker",
    ctaTitle: "Find butikkerne bag tilbuddene",
    ctaText: "Søg på navn eller kategori og se, hvilke butikker der er godkendte partnere.",
    seeStores: "Se butikker",
    footer: "Guiderne er generel forbrugerinformation, ikke personlig rådgivning.",
    footerLinks: "Footer links",
  },
    };

const DA_MONTHS = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
/** "18. december 2026" → timestamp; unreadable dates sort last. */
function guideUpdatedMs(value: string) {
  const m = /(\d{1,2})\.\s+([a-zæøå]+)\s+(\d{4})/i.exec(value || "");
  const month = m ? DA_MONTHS.indexOf(m[2].toLowerCase()) : -1;
  if (!m || month < 0) return 0;
  return Date.UTC(Number(m[3]), month, Number(m[1]));
}

function guideHref(locale: Locale, slug: string) {
  return localePath(locale, `/guides/${slug}`);
}

export default function GuidesPage({ lang = "da" }: { lang?: Locale }) {
  const t = COPY[lang];
  const home = localePath(lang, "/");
  const stores = `${home}#butikker`;
  const guidesPath = localePath(lang, "/guides");
  const guides = getPublishedGuides()
    // Finished seasons sink to the end of the list instead of being promoted first.
    // Round 17: the list follows the update date shown on every card,
    // newest first. A finished season is still labelled (seasonalPast) and is
    // never promoted on the homepage or in a hero banner.
    // Round 23: finished seasons always go last, then newest update first.
    .sort((a, b) => seasonalRank(a.slug) - seasonalRank(b.slug) || guideUpdatedMs(b.updated) - guideUpdatedMs(a.updated))
    .map((guide) => localizeGuide(guide, lang));
  const items: GuideListItem[] = guides.map((guide) => {
    const words = guide.sections.reduce(
      (total, section) => total + section.paragraphs.join(" ").split(/\s+/).length,
      0,
    );
    const minutes = Math.max(1, Math.round(words / 200));
    return {
      slug: guide.slug,
      href: guideHref(lang, guide.slug),
      kicker: guide.kicker,
      format: getGuideFormatLabel(guide, lang),
      title: guide.title,
      lead: guide.lead,
      meta: `${GUIDE_AUTHOR.byline[lang]} · ${guide.updated} · ${t.readingTime(minutes)}`,
      cover: getGuideCover(guide).src,
      seasonalPast: !isSeasonalPromotionActive(guide.slug),
    };
  });

  return (
    <main lang={lang} dir={"ltr"}>
      <SiteHeader />
      <section className="wrap guides-hero">
        <span className="eyebrow muted"><BookOpen size={14} /> {t.eyebrow}</span>
        <h1>{t.title}</h1>
        <p>{t.intro}</p>
        <p className="guides-count">{t.countLabel(guides.length)}</p>
        <a className="text-link" href="/redaktion">
          {t.methodology} <ArrowRight size={15} />
        </a>
      </section>
      <section className="wrap guides-list-section" aria-label={t.eyebrow}>
        <GuidesListFilter items={items} lang={lang} />
      </section>
      <section className="wrap guides-cta">
        <div>
          <h2>{t.ctaTitle}</h2>
          <p>{t.ctaText}</p>
        </div>
        <a className="partner-cta" href={stores}>{t.seeStores} <ArrowRight size={16} /></a>
      </section>
      <SiteFooter />
    </main>
  );
}
