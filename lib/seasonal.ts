/**
 * Seasonal content (29 Dec 2026).
 *
 * A guide about a finished season (Christmas gifts, Christmas food) stays
 * online and indexed, but it must not be promoted on the homepage or at the
 * top of /guides after the season ends. The gate check:abolished reads the
 * same list, so a new seasonal promotion needs an explicit end date here.
 */
export type SeasonalPromotion = {
  slug: string;
  /** ISO timestamp with offset; after this moment the guide is not promoted. */
  until: string;
  season: string;
};

export const SEASONAL_PROMOTIONS: SeasonalPromotion[] = [
  { slug: "julegaver-under-300-kroner", until: "2026-12-26T23:59:59+01:00", season: "jul 2026" },
  // Round 23: the Christmas-food guide was still at the top of /guides in January.
  { slug: "julemad-uden-overforbrug", until: "2026-12-26T23:59:59+01:00", season: "jul 2026" },
];

/** True while the guide may still be promoted (before its season ends). */
export function isSeasonalPromotionActive(slug: string, now = new Date()): boolean {
  const rule = SEASONAL_PROMOTIONS.find((entry) => entry.slug === slug);
  if (!rule) return true;
  return now.getTime() <= new Date(rule.until).getTime();
}

/** Sort helper: promoted (in-season) guides first, finished seasons at the end. */
export function seasonalRank(slug: string, now = new Date()): number {
  return isSeasonalPromotionActive(slug, now) ? 0 : 1;
}
