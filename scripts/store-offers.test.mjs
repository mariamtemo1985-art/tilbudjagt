#!/usr/bin/env node
/**
 * Tests for the store offer absence policy and the per-window alert dedupe
 * (lib/store-offers.mjs). STORE_OFFERS_TESTS_V1
 *
 * Usage: node scripts/store-offers.test.mjs
 */
import { ABSENCE_ATTR, ABSENCE_PHRASE, absenceContradicts, alertWindowKey, alreadyAlerted, isDealCurrent, storeOfferAbsence } from "../lib/store-offers.mjs";

let checks = 0;
let failures = 0;
function ok(cond, label) {
  checks++;
  if (!cond) {
    failures++;
    console.error(`FAIL ${label}`);
  }
}

const base = { slug: "care-copenhagen", name: "Care Copenhagen", partner: true };

// 1. Partner store, no dated deal, no coupon: one factual absence paragraph.
const a = storeOfferAbsence({ ...base, hasDatedDeal: false, hasActiveCoupon: false });
ok(Boolean(a), "absence notice for a partner store without deal and coupon");
ok(a?.title.startsWith(ABSENCE_PHRASE), "absence title starts with the gate phrase");
ok(a?.text.includes("Care Copenhagen"), "absence text names the store");
ok(!/\d/.test(a?.text ?? "0"), "absence text contains no price or date digits");
ok(a?.slug === "care-copenhagen", "absence carries the slug for the rendered marker");

// 2. Any current offer removes the notice.
ok(storeOfferAbsence({ ...base, hasDatedDeal: true, hasActiveCoupon: false }) === null, "no notice while a dated deal exists");
ok(storeOfferAbsence({ ...base, hasDatedDeal: false, hasActiveCoupon: true }) === null, "no notice while an active coupon exists");
ok(storeOfferAbsence({ ...base, hasDatedDeal: true, hasActiveCoupon: true }) === null, "no notice while both exist");

// 3. Non-partner stores keep the generic note.
ok(storeOfferAbsence({ ...base, partner: false, hasDatedDeal: false, hasActiveCoupon: false }) === null, "no absence notice for a non-partner store");

// 4. Absence text contradicting a current offer fails; without an offer it does not.
ok(absenceContradicts(`Section. ${a?.text ?? ""}`, { hasDatedDeal: false, hasActiveCoupon: false }) === false, "absence text accepted when there is no offer");
ok(absenceContradicts(`Intro. ${a?.text ?? ""}`, { hasDatedDeal: true, hasActiveCoupon: false }) === true, "absence text rejected while a dated deal exists");
ok(absenceContradicts("Intro. ingen tilbud med rabat lige nu", { hasDatedDeal: false, hasActiveCoupon: true }) === true, "absence text (lower case) rejected while a coupon exists");
ok(absenceContradicts("Care Copenhagen har aktuelle tilbud.", { hasDatedDeal: false, hasActiveCoupon: false }) === false, "normal text is not flagged");
ok(ABSENCE_ATTR === "data-offers-absent", "rendered marker attribute is stable for the gate");

// 5. One alert per window, the next window alerts again.
const key = alertWindowKey("2026-12-24", "evening");
ok(key === "2026-12-24-evening", "window key is Copenhagen date + slot");
ok(alreadyAlerted([], key) === false, "first failure in a window alerts");
ok(alreadyAlerted([`Automatisk opdatering fejlede.\n- Vindue: ${key}\n- Kørsel: …`], key) === true, "second failure in the same window is suppressed");
ok(alreadyAlerted([`- Vindue: ${key}\n`], alertWindowKey("2026-12-24", "morning")) === false, "another window alerts again");
ok(alreadyAlerted([`- Vindue: ${alertWindowKey("2026-12-23", "evening")}\n`], key) === false, "yesterday's window does not suppress today's");

// 6. Deal freshness mirrors lib/deals.ts (48h): old deals are not current offers.
const now = new Date("2026-12-24T21:30:00Z");
const ago = (h) => new Date(now.getTime() - h * 3600000).toISOString();
ok(isDealCurrent({ checkedAt: ago(43) }, now) === true, "43h-old deal is current");
ok(isDealCurrent({ checkedAt: ago(49) }, now) === false, "49h-old deal is stale (app hides it, so absence text is right)");
ok(isDealCurrent({ checkedAt: new Date(now.getTime() + 3600000).toISOString() }, now) === false, "future timestamp is not a verified check");
ok(isDealCurrent({}, now) === false, "deal without checkedAt is not current");
ok(isDealCurrent({ checkedAt: ago(2), endsAt: "2026-12-20" }, now) === false, "ended deal is not current");
ok(isDealCurrent({ checkedAt: ago(2), endsAt: "2026-12-25" }, now) === true, "deal ending tomorrow is current");

if (failures) {
  console.error(`STORE OFFERS TESTS FAILED: ${failures}/${checks}`);
  process.exit(1);
}
console.log(`STORE OFFERS TESTS OK: ${checks} cases (absence notice, deal/coupon removal, non-partner, contradiction, alert window dedupe)`);
