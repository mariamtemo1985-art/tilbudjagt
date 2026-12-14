import HomePage from "@/components/pages/home-page";

// Refresh the curated weekly deals at most hourly so campaign offers with an
// endsAt date disappear on their own without a new deploy.
export const revalidate = 3600;

export default function Page() {
  return <HomePage />;
}
