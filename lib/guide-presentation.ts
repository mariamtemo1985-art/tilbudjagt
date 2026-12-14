import type { Guide } from "@/lib/guides";
import type { Locale } from "@/lib/i18n";

/**
 * Presentation metadata for the editorial guides.
 *
 * The author is the site's real, named editor and publisher (the owner),
 * not a fictional persona. Covers are original SVG illustrations drawn
 * for TilbudJagt and stored in /public/guides, so no stock licensing is
 * involved. Formats help the guides read as different kinds of material
 * (guide, checklist, comparison, explainer) instead of one template.
 */

export type GuideFormat = "guide" | "tjekliste" | "sammenligning" | "redegorelse";

const FORMAT_BY_SLUG: Record<string, GuideFormat> = {
  "elektroniktilbud-tjekliste": "tjekliste",
  "brugt-elektronik-sikkert": "tjekliste",
  "sammenlign-dagligvarepriser": "sammenligning",
  "mobilabonnement-sammenlign": "sammenligning",
  "affiliate-links-forklaret": "redegorelse",
};

const COVER_BY_SLUG: Record<string, string> = {
  "gennemskue-et-godt-tilbud": "forbrug",
  "sammenlign-dagligvarepriser": "dagligvarer",
  "elektroniktilbud-tjekliste": "elektronik",
  "affiliate-links-forklaret": "forbrug",
  "fortrydelsesret-og-retur": "forbrug",
  "saadan-bruger-du-en-rabatkode": "forbrug",
  "mobilabonnement-sammenlign": "elektronik",
  "brugt-elektronik-sikkert": "elektronik",
  "energibesparelse-derhjemme": "bolig",
  "hjemmekontor-paa-budget": "bolig",
  "sportstoej-og-sko": "sport",
  "hudpleje-rutine": "pleje",
  "legetoej-i-hverdagen": "mode",
  "baeredygtig-mode": "mode",
  "indretning-af-lille-lejlighed": "bolig",
  "hundefoder-og-kaeledyr": "kaeledyr",
};

const FORMAT_LABELS: Record<Locale, Record<GuideFormat, string>> = {
  da: {
    guide: "Guide",
    tjekliste: "Tjekliste",
    sammenligning: "Sammenligning",
    redegorelse: "Redegørelse",
  },
  en: {
    guide: "Guide",
    tjekliste: "Checklist",
    sammenligning: "Comparison",
    redegorelse: "Explainer",
  },
  ar: {
    guide: "دليل",
    tjekliste: "قائمة تحقق",
    sammenligning: "مقارنة",
    redegorelse: "شرح",
  },
};

export const GUIDE_AUTHOR = {
  name: "Mariam Sabri Temo",
  /** The editor's own presentation page on the site. */
  page: "/redaktion",
  byline: {
    da: "Af Mariam Sabri Temo, redaktør",
    en: "By Mariam Sabri Temo, editor",
    ar: "بقلم مريم صبري تيمو، محررة",
  },
} as const;

export const SOURCES_CHECKED = {
  da: "Kilder kontrolleret 14. december 2026",
  en: "Sources checked on 14 December 2026",
  ar: "تم التحقق من المصادر في 14 ديسمبر 2026",
} as const;

export function getGuideCover(guide: Guide): { src: string; alt: string } {
  const key = COVER_BY_SLUG[guide.slug] ?? "forbrug";
  return {
    src: `/guides/cover-${key}.svg`,
    alt: `Illustration til guiden «${guide.title}»`,
  };
}

export function getGuideFormat(guide: Guide): GuideFormat {
  return FORMAT_BY_SLUG[guide.slug] ?? "guide";
}

export function getGuideFormatLabel(guide: Guide, lang: Locale): string {
  return FORMAT_LABELS[lang][getGuideFormat(guide)];
}
