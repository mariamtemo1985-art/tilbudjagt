"use client";

export type ConsentChoice = {
  v: 1;
  analytics: boolean;
  marketing: boolean;
  ts: string;
};

export const CONSENT_KEY = "tilbudjagt_consent";
export const CONSENT_EVENT = "tilbudjagt:consentchange";
export const OPEN_CONSENT_EVENT = "tilbudjagt:openconsent";

// Round 23: a choice is valid for 365 days; after that the banner asks again
// on the next page view (a missing or unreadable date counts as expired).
const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
function freshTs(ts: unknown): boolean {
  if (typeof ts !== "string") return false;
  const t = Date.parse(ts);
  return Number.isFinite(t) && Date.now() - t >= 0 && Date.now() - t <= CONSENT_MAX_AGE_MS;
}

function isValid(value: unknown): value is ConsentChoice {
  if (!value || typeof value !== "object") return false;
  const c = value as Partial<ConsentChoice>;
  return (
    c.v === 1 &&
    typeof c.analytics === "boolean" &&
    typeof c.marketing === "boolean" &&
    freshTs(c.ts)
  );
}

export function readConsent(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveConsent(analytics: boolean, marketing: boolean): ConsentChoice {
  const choice: ConsentChoice = {
    v: 1,
    analytics,
    marketing,
    ts: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(choice));
    const value = `a${analytics ? 1 : 0}m${marketing ? 1 : 0}`;
    // Round 19: Secure on HTTPS only (an http preview keeps a usable cookie).
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `tj_consent=${value}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
  } catch {
    /* storage can be unavailable in private mode; the session still works */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: choice }));
  return choice;
}

export function hasAnalyticsConsent(): boolean {
  return readConsent()?.analytics === true;
}

export function hasMarketingConsent(): boolean {
  return readConsent()?.marketing === true;
}
