import type { Metadata } from "next";
import AdminClient from "./admin-client";

// Internal tool page: never indexed, never linked from public navigation.
export const metadata: Metadata = {
  title: { absolute: "Admin | TilbudJagt.dk" },
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminClient />;
}
