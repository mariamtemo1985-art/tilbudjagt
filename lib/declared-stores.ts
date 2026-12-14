import { STORES, type Store } from "@/lib/stores";
import { INDEXABLE_STORE_SLUGS } from "@/lib/indexable-stores";

/**
 * Stores that are visibly part of the site: they appear on category pages,
 * in coupon codes or in the curated homepage selection. Keeping one declared
 * list prevents "hidden" stores that show products or codes without being
 * listed on /butikker. The list is the union of the indexable stores and every
 * partner used by content/coupons.json and content/deals.json.
 */
export const DECLARED_EXTRA_SLUGS = new Set([
  "bazta-dk",
  "beauty4me",
  "brusefilteret",
  "bymoller",
  "care-copenhagen",
  "din-printer",
  "flicks",
  "fit-fun",
  "hugcare",
  "offi",
  "okologisk-supermarked",
  "soundliving",
  "aeloa",
  "ampmshop",
  "deepbalance",
  "goldi",
  "hamam",
  "happyclean",
  "house-lab",
  "hydrolife",
  "kidskitchen",
  "kurvemageren",
  "matrivo",
  "nordic-water",
  "remsleep",
  "restflow",
  "retrotrojer",
  "skns",
  "t-shirten",
  "trendysun",
]);

export function isDeclaredStore(slug: string): boolean {
  return INDEXABLE_STORE_SLUGS.has(slug) || DECLARED_EXTRA_SLUGS.has(slug);
}

export const DECLARED_STORES: Store[] = STORES.filter((store) =>
  isDeclaredStore(store.slug),
);
