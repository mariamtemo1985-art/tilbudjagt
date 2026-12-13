import type { MetadataRoute } from "next";
import productsMeta from "@/content/products-meta.json";
import { DEAL_CATEGORIES } from "@/lib/deal-categories";
import { getPublishedGuides } from "@/lib/guides";
import { STORES } from "@/lib/stores";
import { isIndexableStore } from "@/lib/indexable-stores";
import {
  danishArabicAlternates,
  languageAlternates,
  localeUrl,
  type Locale,
} from "@/lib/i18n";

export const revalidate = 3600;

const FALLBACK_DATE = new Date("2026-11-19T00:00:00+01:00");
const LEGAL_DATE = new Date("2026-12-13T00:00:00+01:00");
const CONTENT_DATE = new Date("2026-12-13T00:00:00+01:00");
const UPDATED_GUIDES = new Set([
  "black-friday-tjekliste",
  "foetex-tilbudsavis",
  "rema-1000-tilbudsavis",
  "spot-falske-anmeldelser",
  "tilbudsaviser-uden-overforbrug",
]);

function safeDate(value?: string): Date {
  if (!value) return FALLBACK_DATE;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? FALLBACK_DATE : parsed;
}

type ChangeFrequency = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

function translatedPages(
  path: string,
  lastModified: Date,
  changeFrequency: ChangeFrequency,
  priority: number,
  languages: Record<string, string>,
  locales: Locale[] = ["da"],
): MetadataRoute.Sitemap {
  const indexableLanguages = Object.fromEntries(
    Object.entries(languages).filter(
      ([key]) => key === "da-DK" || key === "x-default",
    ),
  );
  return locales.map((locale) => ({
    url: localeUrl(locale, path),
    lastModified,
    changeFrequency,
    priority: locale === "da" ? priority : Math.max(0.3, priority - 0.1),
    alternates: { languages: indexableLanguages },
  }));
}

export default function sitemap(): MetadataRoute.Sitemap {
  const productDate = safeDate(productsMeta.updatedAt);
  const guides = getPublishedGuides();
  const basePages = [
    ...translatedPages("/", FALLBACK_DATE, "daily", 1, languageAlternates("/")),
    ...translatedPages("/butikker", FALLBACK_DATE, "weekly", 0.9, languageAlternates("/butikker")),
    ...translatedPages("/produkter", productDate, "daily", 0.9, languageAlternates("/produkter")),
    ...translatedPages("/rabatkoder", FALLBACK_DATE, "daily", 0.9, languageAlternates("/rabatkoder")),
    ...translatedPages(
      "/guides",
      FALLBACK_DATE,
      "weekly",
      0.8,
      danishArabicAlternates("/guides"),
      ["da"],
    ),
  ];
  const guidePages = guides.flatMap((guide) =>
    translatedPages(
      `/guides/${guide.slug}`,
      UPDATED_GUIDES.has(guide.slug)
        ? CONTENT_DATE
        : safeDate(guide.publishAt),
      "monthly",
      0.6,
      danishArabicAlternates(`/guides/${guide.slug}`),
      ["da"],
    ),
  );
  const storePages = STORES.filter((store) =>
    isIndexableStore(store.slug),
  ).flatMap((store) => {
    const path = `/butikker/${store.slug}`;
    const locales: Locale[] = ["da"];
    const languages: Record<string, string> = {
      "da-DK": localeUrl("da", path),
      "x-default": localeUrl("da", path),
    };
    return translatedPages(
      path,
      safeDate(store.checkedAt),
      "monthly",
      0.6,
      languages,
      locales,
    );
  });
  const categoryPages: MetadataRoute.Sitemap = [
    {
      url: "https://www.tilbudjagt.dk/tilbud",
      lastModified: CONTENT_DATE,
      changeFrequency: "daily",
      priority: 0.8,
    },
    ...DEAL_CATEGORIES.map((category) => ({
      url: `https://www.tilbudjagt.dk/tilbud/${category.slug}`,
      lastModified: productDate,
      changeFrequency: "daily" as ChangeFrequency,
      priority: 0.8,
    })),
  ];
  const danishOnly: MetadataRoute.Sitemap = [
    {
      url: "https://www.tilbudjagt.dk/redaktion",
      lastModified: CONTENT_DATE,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.tilbudjagt.dk/ugens-tilbud",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: "https://www.tilbudjagt.dk/vip",
      lastModified: CONTENT_DATE,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.tilbudjagt.dk/annoncering",
      lastModified: CONTENT_DATE,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.tilbudjagt.dk/partnere",
      lastModified: FALLBACK_DATE,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: "https://www.tilbudjagt.dk/about.html",
      lastModified: LEGAL_DATE,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: "https://www.tilbudjagt.dk/saadan-vaelger-vi-tilbud.html",
      lastModified: LEGAL_DATE,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.tilbudjagt.dk/contact.html",
      lastModified: LEGAL_DATE,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: "https://www.tilbudjagt.dk/privacy.html",
      lastModified: LEGAL_DATE,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: "https://www.tilbudjagt.dk/vilkaar.html",
      lastModified: LEGAL_DATE,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: "https://www.tilbudjagt.dk/cookies.html",
      lastModified: LEGAL_DATE,
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ];

  return [...basePages, ...guidePages, ...storePages, ...categoryPages, ...danishOnly];
}
