import type { MetadataRoute } from "next";
import productsMeta from "@/content/products-meta.json";
import couponsMeta from "@/content/coupons-meta.json";
import { DEAL_CATEGORIES } from "@/lib/deal-categories";
import { getActiveDeals, latestCheckedAt } from "@/lib/deals";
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
// Real change date for the homepage, directory, coupon page and guide index.
const HOME_UPDATE = new Date("2026-12-14T05:00:00+01:00");
const LEGAL_DATE = new Date("2026-12-17T00:00:00+01:00");
const CONTENT_DATE = new Date("2026-12-13T00:00:00+01:00");
const GUIDES_INDEX_DATE = () => new Date(Math.max(...getPublishedGuides().map((guide) => new Date(`${guide.publishAt ?? "2026-11-19"}T00:00:00+01:00`).getTime())));
const UPDATED_GUIDES = new Set<string>([]);

function safeDate(value?: string): Date {
  if (!value) return FALLBACK_DATE;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? FALLBACK_DATE : parsed;
}

function latest(...dates: Date[]): Date {
  return new Date(Math.max(...dates.map((date) => date.getTime())));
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
  const activeDeals = getActiveDeals();
  const dealsChecked = latestCheckedAt(activeDeals);
  const dealsDate = dealsChecked ? new Date(dealsChecked) : HOME_UPDATE;
  const couponsDate = safeDate(couponsMeta.checkedAt);
  const basePages = [
    ...translatedPages("/", latest(HOME_UPDATE, dealsDate), "daily", 1, languageAlternates("/")),
    ...translatedPages("/butikker", HOME_UPDATE, "weekly", 0.9, languageAlternates("/butikker")),
    ...translatedPages("/rabatkoder", latest(HOME_UPDATE, couponsDate, dealsDate), "daily", 0.9, languageAlternates("/rabatkoder")),
    ...translatedPages(
      "/guides",
      GUIDES_INDEX_DATE(),
      "weekly",
      0.8,
      danishArabicAlternates("/guides"),
      ["da"],
    ),
  ];
  const guidePages = guides.flatMap((guide) =>
    translatedPages(
      `/guides/${guide.slug}`,
      guide.slug === "julegaver-under-300-kroner"
        ? new Date("2026-12-18T00:00:00+01:00")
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
    const storeChecked = latestCheckedAt(
      activeDeals.filter((deal) => deal.storeSlug === store.slug),
    );
    const locales: Locale[] = ["da"];
    const languages: Record<string, string> = {
      "da-DK": localeUrl("da", path),
      "x-default": localeUrl("da", path),
    };
    return translatedPages(
      path,
      storeChecked ? latest(safeDate(store.checkedAt), new Date(storeChecked)) : safeDate(store.checkedAt),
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
    ...(activeDeals.length
      ? [{
          url: "https://www.tilbudjagt.dk/ugens-tilbud",
          lastModified: dealsDate,
          changeFrequency: "daily" as ChangeFrequency,
          priority: 0.9,
        }]
      : []),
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
    // Linked from the site footer and indexable, but missing from the
    // sitemap until 2026-12-25 (61 -> 62 URLs).
    // Round 23: «Tilbudsbrev» is linked from the header on every page but was
    // missing from the sitemap.
    {
      url: "https://www.tilbudjagt.dk/vip",
      lastModified: new Date("2026-12-16T05:00:00+01:00"),
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: "https://www.tilbudjagt.dk/annoncering",
      lastModified: new Date("2026-12-16T05:00:00+01:00"),
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: "https://www.tilbudjagt.dk/contact.html",
      lastModified: LEGAL_DATE,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: "https://www.tilbudjagt.dk/privacy",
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
