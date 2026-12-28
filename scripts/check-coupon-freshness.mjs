#!/usr/bin/env node
/**
 * Coupon verification gate (root cause of the 27 Dec 2026 review: one global
 * manual `checkedAt` that nobody renewed, and no rule that stopped an old or
 * expired code from being published).
 *
 * Rules:
 * 1. Every entry states its state: `hidden: true|false` and, when visible,
 *    `verifiedAt` (YYYY-MM-DD, Copenhagen) and `verifiedSource` (https URL).
 *    Hidden entries must explain why (`hiddenReason`).
 * 2. A visible code must be verified at most 7 days ago and not in the future.
 * 3. A visible code must not be expired (concrete `expiresAt` or Danish date
 *    text in `expires`).
 * 4. While at least one code is visible, `checkedAt` must be at most 7 days old
 *    and not older than the newest per-code verification date. The gate never
 *    renews any date itself; it only reports the real ones.
 * Hidden, expired entries are reported so they can be deleted from the file.
 */
import { appendFile, readFile, readdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_DAYS = 7;
const MONTHS = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const coupons = JSON.parse(await readFile(resolve(root, "content/coupons.json"), "utf8"));
const meta = JSON.parse(await readFile(resolve(root, "content/coupons-meta.json"), "utf8"));

const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen" }).format(new Date());
const dayDiff = (from, to) => {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Number.isFinite(a) && Number.isFinite(b) ? Math.round((b - a) / 86_400_000) : null;
};
const isDay = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(`${v}T00:00:00Z`));
const danishExpiryDay = (text) => {
  const m = /(\d{1,2})\.\s*([a-zæøå]+)\s*(\d{4})/i.exec(String(text ?? ""));
  if (!m) return null;
  const month = MONTHS.indexOf(m[2].toLowerCase()) + 1;
  if (!month) return null;
  return `${m[3]}-${String(month).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`;
};

const errors = [];
const notes = [];
const fail = (msg) => errors.push(msg);
const visible = [];

if (!Array.isArray(coupons)) fail("coupons.json is not an array");
for (const c of coupons ?? []) {
  const id = `${c.store}: ${c.code}`;
  if (typeof c.hidden !== "boolean") {
    fail(`${id}: no «hidden» flag; a code must be explicitly shown or hidden`);
    continue;
  }
  const expiry = c.expiresAt ?? danishExpiryDay(c.expires);
  const expired = Boolean(expiry && expiry < today);
  if (c.hidden) {
    if (!c.hiddenReason) fail(`${id}: hidden without «hiddenReason»`);
    if (expired) notes.push(`${id}: hidden and expired since ${expiry} – delete the entry from content/coupons.json`);
    continue;
  }
  visible.push(c);
  if (expired) fail(`${id}: expired code (${expiry}) is visible`);
  if (!isDay(c.verifiedAt)) fail(`${id}: visible without a valid «verifiedAt» (YYYY-MM-DD)`);
  else {
    const age = dayDiff(c.verifiedAt, today);
    if (age < 0) fail(`${id}: verifiedAt ${c.verifiedAt} is in the future`);
    else if (age > MAX_DAYS) fail(`${id}: verifiedAt ${c.verifiedAt} is ${age} days old (max ${MAX_DAYS})`);
  }
  if (typeof c.verifiedSource !== "string" || !/^https:\/\//.test(c.verifiedSource)) {
    fail(`${id}: visible without a documented «verifiedSource» (https URL)`);
  }
}

let summary;
if (visible.length > 0) {
  if (!isDay(String(meta.checkedAt ?? "").slice(0, 10))) fail("coupons-meta.json has no valid checkedAt");
  else {
    const checkedDay = String(meta.checkedAt).slice(0, 10);
    const age = dayDiff(checkedDay, today);
    if (age === null || age < 0 || age > MAX_DAYS) fail(`checkedAt ${meta.checkedAt} is ${age} days old (max ${MAX_DAYS})`);
    const newest = visible.map((c) => c.verifiedAt).filter(isDay).sort().at(-1);
    if (newest && checkedDay < newest) fail(`checkedAt ${checkedDay} is older than the newest per-code verification ${newest}`);
  }
  summary = `Coupon verification: ${visible.length} visible, all ≤${MAX_DAYS} days (checkedAt ${meta.checkedAt})`;
} else {
  summary = `Coupon verification: 0 visible codes, ${coupons?.length ?? 0} hidden; no code and no check date is published as current`;
}

const all = Array.isArray(coupons) ? coupons : [];
if (meta.verifiedCount !== undefined && meta.verifiedCount !== visible.length) fail(`coupons-meta.json verifiedCount=${meta.verifiedCount}, actual ${visible.length}`);
if (meta.hiddenCount !== undefined && meta.hiddenCount !== all.length - visible.length) {
  fail(`coupons-meta.json hiddenCount=${meta.hiddenCount}, actual ${all.length - visible.length}`);
}


// 5. No hidden code may be written as a literal in the UI (e.g. a search placeholder example).
// 6. A visible code may only link to the store's proven Partner-ads affiliate link.
const UI_DIRS = ["app", "components", "lib"];
async function sourceFiles(dir) {
  const out = [];
  for (const entry of await readdir(resolve(root, dir), { withFileTypes: true })) {
    const path = resolve(root, dir, entry.name);
    if (entry.isDirectory()) out.push(...(await sourceFiles(`${dir}/${entry.name}`)));
    else if (/\.(tsx?|mjs|jsx?|mdx?)$/.test(entry.name)) out.push(path);
  }
  return out;
}
const hiddenCodes = (Array.isArray(coupons) ? coupons : []).filter((c) => c.hidden === true && c.code).map((c) => c.code);
if (hiddenCodes.length) {
  for (const dir of UI_DIRS) {
    for (const file of await sourceFiles(dir)) {
      const text = await readFile(file, "utf8");
      for (const code of hiddenCodes) {
        const re = new RegExp(`(?<![A-Za-z0-9])${code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z0-9])`);
        if (re.test(text)) fail(`${file.slice(root.length + 1)}: mentions hidden code «${code}»; examples and text may only name visible codes`);
      }
    }
  }
}
const storesRaw = JSON.parse(await readFile(resolve(root, "content/stores.json"), "utf8"));
const storeList = Array.isArray(storesRaw) ? storesRaw : storesRaw.stores ?? [];
for (const c of visible) {
  const store = storeList.find((s) => s.slug === c.slug);
  if (!store) { fail(`${c.store}: ${c.code} – no store entry with slug «${c.slug}»`); continue; }
  if (!store.affiliateUrl || store.affiliateUrl !== c.url) fail(`${c.store}: ${c.code} – link ${c.url} is not the store's proven Partner-ads link (${store.affiliateUrl ?? "none"})`);
  else if (!/^https:\/\/www\.partner-ads\.com\/dk\/klikbanner\.php\?.*partnerid=58143/.test(c.url)) fail(`${c.store}: ${c.code} – link is not a Partner-ads klikbanner link for publisher 58143`);
}

const ok = errors.length === 0;
console.log(`${ok ? "OK" : "FAIL"}: ${summary}`);
for (const n of notes) console.log(`note: ${n}`);
for (const e of errors) console.error(`error: ${e}`);
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(
    process.env.GITHUB_STEP_SUMMARY,
    `\n### Coupon verification\n\n- ${ok ? "OK" : "FAIL"}: ${summary}\n${[...notes, ...errors].map((l) => `- ${l}`).join("\n")}\n- This check does not change coupons.json or coupons-meta.json. A code is shown only with a dated source no older than ${MAX_DAYS} days.\n`,
  );
}
if (!ok) {
  console.error("Coupons not verified or expired. Verify each code at its documented source, set verifiedAt/verifiedSource, or set hidden=true with hiddenReason.");
  process.exitCode = 1;
}
