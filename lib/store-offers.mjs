/**
 * Store offer absence policy (STORE_OFFERS_V1), shared by the store page
 * renderer (app/butikker/[slug]/store-detail.tsx), the pre-publish gate
 * (scripts/store-pages-gate.mjs) and the unit tests.
 *
 * Rule: an optional partner store without any dated deal from the latest
 * approved feed read AND without an active coupon shows one factual absence
 * paragraph. It never invents an offer, never shows an old price as current
 * and disappears automatically as soon as a deal or coupon exists again.
 * The gate rejects the paragraph when a current offer or coupon exists.
 */
export const ABSENCE_PHRASE = "Ingen tilbud med rabat";
export const ABSENCE_ATTR = "data-offers-absent";

/**
 * @param {{ slug: string, name: string, partner: boolean, hasDatedDeal: boolean, hasActiveCoupon: boolean }} input
 * @returns {{ slug: string, title: string, body: string, text: string } | null}
 */
export function storeOfferAbsence({ slug, name, partner, hasDatedDeal, hasActiveCoupon }) {
  if (!partner || hasDatedDeal || hasActiveCoupon) return null;
  const title = `${ABSENCE_PHRASE} fra ${name} lige nu`;
  const body =
    `${name} har lige nu hverken tilbud med rabat eller en aktiv rabatkode. ` +
    "Vi viser kun en pris, når butikkens godkendte produktfeed har et datofestet prisfald på en vare på lager. " +
    "Feltet forsvinder automatisk, når butikken igen har et tilbud eller en rabatkode.";
  return { slug, title, body, text: `${title}. ${body}` };
}

/**
 * Same freshness rule as lib/deals.ts (MAX_DEAL_AGE_HOURS = 48): a dated deal
 * counts as current only when checkedAt is a real timestamp no older than 48
 * hours, not in the future, and endsAt (if any) is not before today
 * (Europe/Copenhagen). Old prices are never treated as current offers.
 * @param {{ checkedAt?: string, endsAt?: string }} deal
 * @param {Date} now
 */
export function isDealCurrent(deal, now = new Date(), todayCph = copenhagenDay(now)) {
  const checked = deal?.checkedAt ? new Date(deal.checkedAt) : null;
  if (!checked || Number.isNaN(checked.getTime())) return false;
  const age = now.getTime() - checked.getTime();
  if (age < 0 || age > 48 * 60 * 60 * 1000) return false;
  if (deal.endsAt && deal.endsAt < todayCph) return false;
  return true;
}

/** @param {Date} now */
export function copenhagenDay(now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen" }).format(now);
}

/**
 * True when a text claims that there are no offers while a dated deal or an
 * active coupon exists (absence text contradicting current offers).
 * @param {string} pageText
 * @param {{ hasDatedDeal: boolean, hasActiveCoupon: boolean }} state
 */
export function absenceContradicts(pageText, { hasDatedDeal, hasActiveCoupon }) {
  if (!hasDatedDeal && !hasActiveCoupon) return false;
  return new RegExp(ABSENCE_PHRASE, "i").test(String(pageText ?? ""));
}

/**
 * One alert per refresh window: the key is the Copenhagen window day plus the
 * slot (e.g. "2026-12-24-evening"). A repeated failure in the same window is
 * suppressed; the next window alerts again.
 * @param {string} localDate YYYY-MM-DD in Europe/Copenhagen
 * @param {string} slot morning | evening
 */
export function alertWindowKey(localDate, slot) {
  return `${localDate}-${slot}`;
}

/**
 * @param {string[]} commentBodies
 * @param {string} key
 */
export function alreadyAlerted(commentBodies, key) {
  const marker = `Vindue: ${key}`;
  return (commentBodies ?? []).some((body) => String(body ?? "").includes(marker));
}
