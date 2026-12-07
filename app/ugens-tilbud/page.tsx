import UgensTilbudPage from "@/components/pages/ugens-tilbud-page";

export { metadata } from "@/components/pages/ugens-tilbud-page";
export const revalidate = 3600;

export default function Page() {
  return <UgensTilbudPage />;
}
