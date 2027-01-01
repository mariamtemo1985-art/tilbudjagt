#!/usr/bin/env node
/**
 * Round 21 (1 Jan 2027): expired coupon codes are removed automatically.
 *
 * Owner rule (28 Dec 2026): «ÆLOA PLASTIKFRI20 … gyldig til 31-12-2026,
 * fjernes efter udløb.» The site already hid expired codes at render time,
 * but the code stayed in content/coupons.json. On 1 Jan 2027 the scheduled
 * refresh therefore died in check:pages («expired coupon in coupons.json:
 * PLASTIKFRI20») before it could commit new prices.
 *
 * This script removes every coupon whose concrete expiry date (expiresAt, or
 * the Danish «D. måned YYYY» text) is before today (Europe/Copenhagen) from
 * coupons.json, and updates the link count in coupons-meta.json. It runs in
 * both refresh workflows before the gates and the build.
 *
 *   node scripts/expire-coupons.mjs           # remove expired codes (write)
 *   node scripts/expire-coupons.mjs --check   # exit 1 if any expired code is present
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const MONTHS = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen" }).format(new Date());

export function expiryDay(coupon) {
  if (typeof coupon.expiresAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(coupon.expiresAt)) return coupon.expiresAt;
  const m = /(\d{1,2})\.\s*([a-zæøå]+)\s*(\d{4})/i.exec(String(coupon.expires || ""));
  if (!m) return null;
  const month = MONTHS.indexOf(m[2].toLowerCase()) + 1;
  if (!month) return null;
  return `${m[3]}-${String(month).padStart(2, "0")}-${String(Number(m[1])).padStart(2, "0")}`;
}

export function splitExpired(coupons, day = today) {
  const kept = [], expired = [];
  for (const c of coupons) {
    const e = expiryDay(c);
    if (e && e < day) expired.push(c);
    else kept.push(c);
  }
  return { kept, expired };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) main();

function main() {
const couponsPath = join(root, "content/coupons.json");
const metaPath = join(root, "content/coupons-meta.json");
const coupons = JSON.parse(readFileSync(couponsPath, "utf8"));
if (!Array.isArray(coupons)) {
  console.error("FAIL: content/coupons.json is not a list");
  process.exit(1);
}
const { kept, expired } = splitExpired(coupons);

if (process.argv.includes("--check")) {
  if (expired.length) {
    console.error(`FAIL: expired coupon(s) still in content/coupons.json: ${expired.map((c) => `${c.code} (${c.expires || c.expiresAt})`).join(", ")}`);
    process.exit(1);
  }
  console.log(`COUPON EXPIRY OK: no expired code in content/coupons.json (${coupons.length} codes, today ${today})`);
  process.exit(0);
}

if (!expired.length) {
  console.log(`Coupon expiry: nothing to remove (${coupons.length} codes, today ${today})`);
  process.exit(0);
}
const keepFormat = readFileSync(couponsPath, "utf8");
const trailing = keepFormat.endsWith("\n") ? "\n" : "";
writeFileSync(couponsPath, JSON.stringify(kept, null, 2) + trailing);
try {
  const meta = JSON.parse(readFileSync(metaPath, "utf8"));
  meta.linksCheckedCount = Math.min(Number(meta.linksCheckedCount) || 0, kept.length);
  writeFileSync(metaPath, JSON.stringify(meta, null, 2) + (readFileSync(metaPath, "utf8").endsWith("\n") ? "\n" : ""));
} catch { /* meta file is optional for this step */ }
console.log(`Coupon expiry: removed ${expired.length} expired code(s) on ${today}: ${expired.map((c) => `${c.code} (${c.store}, ${c.expires || c.expiresAt})`).join(", ")}; ${kept.length} code(s) left`);
}
