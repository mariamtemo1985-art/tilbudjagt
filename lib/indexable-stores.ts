// Stores with either verified offers or substantial unique SEO content.
// Only these store pages are indexable and included in the sitemap.
// Stores without offers or unique content stay accessible to users but use
// noindex until they have enough value for search.
export const INDEXABLE_STORE_SLUGS = new Set([
  "aeloa",
  "ampmshop",
  "boligcenter",
  "boozt",
  "cleanstream",
  "copenhagenpure",
  "deepbalance",
  "dyson",
  "elgiganten",
  "global-urban-jewelry",
  "goldi",
  "gucca",
  "hamam",
  "house-lab",
  "hydrolife",
  "jysk",
  "kidskitchen",
  "kurvemageren",
  "lauridsen-vine",
  "loevbjerg",
  "matas",
  "netto",
  "nordgreen",
  "nordic-water",
  "power",
  "proshop",
  "remsleep",
  "retrotrojer",
  "sephora",
  "skns",
  "soundliving",
  "t-shirten",
  "topsko",
  "trendysun",
]);

export function isIndexableStore(slug: string): boolean {
  return INDEXABLE_STORE_SLUGS.has(slug);
}
