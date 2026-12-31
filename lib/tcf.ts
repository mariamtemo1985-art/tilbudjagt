"use client";

/**
 * IAB TCF v2.2 bridge for a Google-certified CMP (AdSense «Privatliv og
 * beskeder» GDPR-message with TCF).
 *
 * Round 18 (31 Dec 2026): the site keeps its own first-party consent banner
 * until a TCF CMP is actually present on the page. When `window.__tcfapi`
 * exists, the site steps aside: no own consent is written, and analytics /
 * ad storage follow the CMP's purpose consents instead:
 *   - analytics (GA, Clarity): Purpose 1 – store and/or access information
 *   - marketing (AdSense): Purposes 2, 3 and 4 all consented
 * This never overrides a first-party choice the user already made; the
 * caller decides which source wins.
 */

export type TcfConsent = {
  analytics: boolean;
  marketing: boolean;
  tcString: string;
  gdprApplies: boolean;
};

type TcfApi = (
  command: string,
  version: number,
  callback: (tcData: Record<string, unknown>, success: boolean) => void,
  parameter?: unknown,
) => void;

declare global {
  interface Window {
    __tcfapi?: TcfApi;
  }
}

export const TCF_CONSENT_EVENT = "tilbudjagt:tcfconsent";

export function tcfApiPresent(): boolean {
  if (typeof window === "undefined") return false;
  return typeof window.__tcfapi === "function";
}

function toConsent(tcData: Record<string, unknown>): TcfConsent {
  const consents = (tcData.purpose as { consents?: Record<string, boolean> } | undefined)?.consents ?? {};
  return {
    analytics: consents["1"] === true,
    marketing: consents["2"] === true && consents["3"] === true && consents["4"] === true,
    tcString: typeof tcData.tcString === "string" ? tcData.tcString : "",
    gdprApplies: tcData.gdprApplies !== false,
  };
}

/** Wait (briefly) for a TCF CMP to register itself on the page. */
export function waitForTcfApi(timeoutMs = 3000): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (tcfApiPresent()) return Promise.resolve(true);
  return new Promise((resolve) => {
    const started = Date.now();
    const timer = window.setInterval(() => {
      if (tcfApiPresent()) {
        window.clearInterval(timer);
        resolve(true);
      } else if (Date.now() - started > timeoutMs) {
        window.clearInterval(timer);
        resolve(false);
      }
    }, 150);
  });
}

/** Latest consent from the TCF CMP, or null when there is no TCF CMP. */
export function readTcfConsent(): TcfConsent | null {
  if (!tcfApiPresent()) return null;
  const cached = (window as unknown as { __tjTcfConsent?: TcfConsent }).__tjTcfConsent;
  return cached ?? null;
}

/** Subscribe to CMP consent updates. Returns an unsubscribe function. */
export function subscribeTcfConsent(onChange: (consent: TcfConsent) => void): () => void {
  if (!tcfApiPresent() || !window.__tcfapi) return () => {};
  const api = window.__tcfapi;
  const listener = (tcData: Record<string, unknown>, success: boolean) => {
    if (!success) return;
    if (tcData.eventStatus === "tcloaded" || tcData.eventStatus === "useractioncomplete") {
      const consent = toConsent(tcData);
      (window as unknown as { __tjTcfConsent?: TcfConsent }).__tjTcfConsent = consent;
      onChange(consent);
    }
  };
  api("addEventListener", 2.2, listener);
  return () => api("removeEventListener", 2.2, listener);
}

/** Re-open the CMP message instead of the site's own settings. */
export function openTcfCmp(): boolean {
  if (!tcfApiPresent() || !window.__tcfapi) return false;
  window.__tcfapi("displayConsentUI", 2.2, () => {});
  return true;
}
