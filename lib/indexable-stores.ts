// Stores with substantial unique Danish SEO content.
// Only these store pages are indexable and included in the sitemap.
// Locale versions are added only when that locale has translated SEO content.
// Stores without unique content stay accessible to users but use noindex
// until they have enough value for search.
import {
  getStoreSeoContent,
  hasSubstantialStoreSeo,
} from "@/lib/store-seo-content";

export const INDEXABLE_STORE_SLUGS = new Set([
  "ampmshop",
  "boligcenter",
  "boozt",
  "cleanstream",
  "copenhagenpure",
  "dyson",
  "elgiganten",
  "global-urban-jewelry",
  "gucca",
  "house-lab",
  "jysk",
  "loevbjerg",
  "matas",
  "netto",
  "nordgreen",
  "power",
  "proshop",
  "sephora",
  "soundliving",
  "topsko",
  "trendysun",
]);

export function isIndexableStore(slug: string): boolean {
  return (
    INDEXABLE_STORE_SLUGS.has(slug) &&
    hasSubstantialStoreSeo(getStoreSeoContent(slug))
  );
}
