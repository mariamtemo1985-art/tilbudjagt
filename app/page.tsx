import HomePage from "@/components/pages/home-page";
import { isSeasonalPromotionActive } from "@/lib/seasonal";
import { getDealsBySaving } from "@/lib/deals";
import { getPublishedGuides } from "@/lib/guides";
import { getPriceComparisons } from "@/lib/price-comparisons";

// Refresh the dated weekly deals hourly; a deal older than 48 hours is
// filtered out by lib/deals.ts even before the next deploy.
export const revalidate = 3600;

export default function Page() {
  const weeklyDeals = getDealsBySaving(4);
  const comparisons = getPriceComparisons();
  // A finished season (lib/seasonal.ts) is never promoted on the homepage.
  // Same date as /guides and the article: guide.updated (round 13).
  const latestGuides = getPublishedGuides()
    .filter((guide) => isSeasonalPromotionActive(guide.slug))
    .sort((a, b) => b.updated.localeCompare(a.updated))
    .slice(0, 3)
    .map((guide) => ({
      slug: guide.slug,
      kicker: guide.kicker,
      title: guide.title,
      date: guide.updated,
    }));
  return (
    <HomePage
      weeklyDeals={weeklyDeals}
      comparisons={{ cross: comparisons.cross, unit: comparisons.unit }}
      latestGuides={latestGuides}
    />
  );
}
