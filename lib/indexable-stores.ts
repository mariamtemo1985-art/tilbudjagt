// Stores with substantial unique Danish SEO content.
// Only these store pages are indexable and included in the sitemap.
// The site is Danish-only; stores without unique reviewed content have no
// detail route at all instead of a thin, indexable placeholder.
import {
  getStoreSeoContent,
  hasSubstantialStoreSeo,
} from "@/lib/store-seo-content";

export const INDEXABLE_STORE_SLUGS = new Set([
  "beauty4me",
  "boozt",
  "brusefilteret",
  "bymoller",
  "care-copenhagen",
  "dyson",
  "elgiganten",
  "fit-fun",
  "flicks",
  "global-urban-jewelry",
  "goldi",
  "gucca",
  "house-lab",
  "hugcare",
  "jysk",
  "matas",
  "netto",
  "okologisk-supermarked",
  "power",
  "proshop",
  "sephora",
  "soundliving",
  "topsko",
  "vinkoleskabet",
]);

export function isIndexableStore(slug: string): boolean {
  return (
    INDEXABLE_STORE_SLUGS.has(slug) &&
    hasSubstantialStoreSeo(getStoreSeoContent(slug))
  );
}
