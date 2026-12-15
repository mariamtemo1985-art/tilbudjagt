import HomePage from "@/components/pages/home-page";
import { getFeaturedDeals } from "@/lib/deals";

// Refresh the dated weekly deals hourly; a deal older than 48 hours is
// filtered out by lib/deals.ts even before the next deploy.
export const revalidate = 3600;

export default function Page() {
  const weeklyDeals = getFeaturedDeals(4);
  return <HomePage weeklyDeals={weeklyDeals} />;
}
