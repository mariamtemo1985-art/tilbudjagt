import HomePage from "@/components/pages/home-page";
import { isSeasonalPromotionActive } from "@/lib/seasonal";
import { getDealsBySaving } from "@/lib/deals";
import { getPublishedGuides } from "@/lib/guides";
import { getPriceComparisons } from "@/lib/price-comparisons";

// Refresh the dated weekly deals hourly; a deal older than 48 hours is
// filtered out by lib/deals.ts even before the next deploy.
export const revalidate = 3600;

const guideDate = new Intl.DateTimeFormat("da-DK", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Copenhagen",
});

export default function Page() {
  const weeklyDeals = getDealsBySaving(4);
  const comparisons = getPriceComparisons();
  // A finished season (lib/seasonal.ts) is never promoted on the homepage.
  const latestGuides = getPublishedGuides()
    .filter((guide) => isSeasonalPromotionActive(guide.slug))
    .sort((a, b) => (b.publishAt ?? "").localeCompare(a.publishAt ?? ""))
    .slice(0, 3)
    .map((guide) => ({
      slug: guide.slug,
      kicker: guide.kicker,
      title: guide.title,
      date: guide.publishAt ? guideDate.format(new Date(guide.publishAt)) : guide.updated,
    }));
  return (
    <HomePage
      weeklyDeals={weeklyDeals}
      comparisons={{ cross: comparisons.cross, unit: comparisons.unit }}
      latestGuides={latestGuides}
    />
  );
}
