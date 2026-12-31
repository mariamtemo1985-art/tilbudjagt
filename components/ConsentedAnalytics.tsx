"use client";

import { useEffect, useState } from "react";
import { Analytics } from "@vercel/analytics/next";
import { analyticsAllowed, onConsentChange } from "@/lib/consent-runtime";

/**
 * Round 18: Vercel Web Analytics is only mounted after a real analytics
 * consent (own banner or TCF Purpose 1). Before a choice no analytics
 * script or request is loaded from the page.
 */
export default function ConsentedAnalytics() {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const sync = () => setAllowed(analyticsAllowed());
    // Give a TCF CMP a moment to register; until then nothing is loaded.
    const t = window.setTimeout(sync, 300);
    const off = onConsentChange(sync);
    return () => {
      window.clearTimeout(t);
      off();
    };
  }, []);

  if (!allowed) return null;
  return <Analytics />;
}
