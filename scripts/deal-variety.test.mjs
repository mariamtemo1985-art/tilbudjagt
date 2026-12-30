// Round 13 gate: the real weekly deals list (content/deals.json) is reordered
// with lib/search-match.mjs diversify exactly like lib/deals.ts
// getDealsBySaving, and must never show two colour variants back to back.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dealFamily, diversify } from "../lib/search-match.mjs";

const deals = JSON.parse(readFileSync(new URL("../content/deals.json", import.meta.url), "utf8"));
const now = Date.now();
const maxAge = 48 * 60 * 60 * 1000;
const seen = new Set();
const active = [];
for (const d of deals) {
  const t = new Date(d.checkedAt).getTime();
  if (!Number.isFinite(t) || now - t < 0 || now - t > maxAge) continue;
  const key = `${d.storeSlug}|${d.title}|${d.price}`;
  if (seen.has(key)) continue;
  seen.add(key);
  if (d.oldPrice >= 80 && d.discount >= 12 && d.discount <= 80) active.push(d);
}
const sorted = active.sort(
  (a, b) => (b.oldPrice - b.price) - (a.oldPrice - a.price) || b.discount - a.discount || a.price - b.price,
);
const before = sorted.map((d) => `${d.storeSlug}|${d.title}|${d.price}`).sort();
const out = diversify(sorted);
assert.deepEqual(out.map((d) => `${d.storeSlug}|${d.title}|${d.price}`).sort(), before, "no deal dropped or changed");
for (let i = 1; i < out.length; i++) {
  assert.notEqual(dealFamily(out[i]), dealFamily(out[i - 1]), `same-family neighbours: «${out[i - 1].title}» / «${out[i].title}»`);
}
console.log(`deal-variety: ${out.length} deals, first 6: ${out.slice(0, 6).map((d) => d.title).join(" | ")}`);
