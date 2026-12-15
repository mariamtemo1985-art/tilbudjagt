import RabatkoderPage from "@/components/pages/rabatkoder-page";

export { metadata } from "@/components/pages/rabatkoder-page";

// Coupons expire by date and deals are only valid for 48 hours; rebuild the
// static page hourly so expired entries disappear without a deploy.
export const revalidate = 3600;

export default function Page() {
  return <RabatkoderPage lang="da" />;
}
