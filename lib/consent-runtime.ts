"use client";

import { CONSENT_EVENT, readConsent } from "@/lib/consent";
import { readTcfConsent, subscribeTcfConsent, tcfApiPresent } from "@/lib/tcf";

export type ResolvedConsent = {
  analytics: boolean;
  marketing: boolean;
  source: "none" | "site" | "tcf";
};

/**
 * Round 18: one place that answers «may we load analytics / ad storage?».
 * A TCF CMP (Google-certified, activated in AdSense) wins when present;
 * otherwise the site's own consent banner applies. Without any choice the
 * answer is false — nothing analytics-related may load before a choice.
 */
export function resolveConsent(): ResolvedConsent {
  if (tcfApiPresent()) {
    const tcf = readTcfConsent();
    if (tcf) return { analytics: tcf.analytics, marketing: tcf.marketing, source: "tcf" };
    // CMP present but no decision yet: nothing is granted.
    return { analytics: false, marketing: false, source: "tcf" };
  }
  const own = readConsent();
  if (own) return { analytics: own.analytics, marketing: own.marketing, source: "site" };
  return { analytics: false, marketing: false, source: "none" };
}

export function analyticsAllowed(): boolean {
  return resolveConsent().analytics;
}

export function marketingAllowed(): boolean {
  return resolveConsent().marketing;
}

/** Fires on the site's own consent event and on CMP updates. */
export function onConsentChange(cb: () => void): () => void {
  window.addEventListener(CONSENT_EVENT, cb);
  const offTcf = subscribeTcfConsent(() => cb());
  return () => {
    window.removeEventListener(CONSENT_EVENT, cb);
    offTcf();
  };
}
