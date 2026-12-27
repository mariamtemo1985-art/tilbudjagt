#!/usr/bin/env node
/**
 * IndexNow change plan (2026-12-27). Runs locally and in CI; never sends
 * anything. Only the cron route (app/api/cron/indexnow) submits URLs, and it
 * submits only the reviewed content/indexnow-pending.json list.
 *
 * A URL counts as "new or changed" when the last Git date of its editorial
 * sources in the current worktree is newer than the date recorded in
 * content/indexnow-state.json. Price-feed files (deals, coupons, price
 * search) are deliberately not sources: a scheduled price refresh alone must
 * not resubmit every page.
 *
 * Modes:
 *   (default)        print the pending list, validate it, write nothing
 *   --write-pending  write content/indexnow-pending.json (publish time)
 *   --write-state    write content/indexnow-state.json + empty pending (after publish)
 *   --check          gate: committed pending equals the computed plan and is valid
 *   --self-test      local negative tests (no files changed, no network)
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://www.tilbudjagt.dk";
const HOST = "www.tilbudjagt.dk";
const STATE = "content/indexnow-state.json";
const PENDING = "content/indexnow-pending.json";
const BASE_REF = process.env.INDEXNOW_BASE_REF || "HEAD";
const args = new Set(process.argv.slice(2));

const MONTHS = { januar: 1, februar: 2, marts: 3, april: 4, maj: 5, juni: 6, juli: 7, august: 8, september: 9, oktober: 10, november: 11, december: 12 };
const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen" }).format(new Date());

const git = (a) => execFileSync("git", a, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
function gitDate(p) {
  try {
    const d = git(["log", "-1", "--format=%cs", BASE_REF, "--", p]);
    return d || null;
  } catch {
    return null;
  }
}
function worktreeDate(p) {
  if (!existsSync(path.join(root, p))) return null;
  if (process.env.INDEXNOW_FROM_REF === "1") return gitDate(p) ?? today();
  try {
    execFileSync("git", ["diff", "--quiet", BASE_REF, "--", p], { cwd: root, stdio: "ignore" });
    return gitDate(p) ?? today();
  } catch {
    return today();
  }
}
function daDate(s) {
  const m = /(\d{1,2})\. (\w+) (\d{4})/.exec(s || "");
  if (!m || !MONTHS[m[2]]) return null;
  return `${m[3]}-${String(MONTHS[m[2]]).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}
const maxDate = (...ds) => ds.filter(Boolean).sort().at(-1) ?? today();

export function canonicalize(url) {
  let u;
  try { u = new URL(url); } catch { return ""; }
  if (u.protocol !== "https:" || u.hostname !== HOST || u.search || u.hash) return "";
  if (u.pathname === "/privacy.html") return `${SITE}/privacy`;
  if (u.pathname !== "/" && u.pathname.endsWith("/")) return "";
  return `${SITE}${u.pathname}`;
}

function sitemapPaths() {
  const file = path.join(root, ".next/server/app/sitemap.xml.body");
  if (!existsSync(file)) {
    console.error("Missing .next/server/app/sitemap.xml.body – run `npm run build` first.");
    process.exit(2);
  }
  const xml = readFileSync(file, "utf8");
  return [...new Set([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1].replace(/&amp;/g, "&")).pathname))];
}

function sourcesFor(p) {
  if (p === "/") return ["components/pages/home-page.tsx", "app/page.tsx"];
  if (p === "/butikker") return ["content/stores.json", "app/butikker/page.tsx", "app/butikker/store-browser.tsx"];
  if (p.startsWith("/butikker/")) return ["content/stores.json", "content/store-pages.json", "app/butikker/[slug]/store-detail.tsx", "app/butikker/[slug]/page.tsx"];
  if (p === "/guides") return ["content/guides-2026-q4.json", "components/pages/guides-page.tsx", "components/guides-list-filter.tsx"];
  if (p.startsWith("/guides/")) return ["content/guides-2026-q4.json"];
  if (p === "/rabatkoder") return ["components/pages/rabatkoder-page.tsx", "components/coupon-directory.tsx"];
  if (p === "/ugens-tilbud") return ["components/pages/ugens-tilbud-page.tsx"];
  if (p === "/annoncering") return ["app/annoncering/page.tsx"];
  if (p === "/vip") return ["app/vip/page.tsx", "components/vip-waitlist-form.tsx"];
  if (p === "/tilbud" || p.startsWith("/tilbud/")) return ["app/tilbud", "lib/deal-categories.ts"];
  if (p === "/privacy") return ["public/privacy.html"];
  if (p.endsWith(".html")) return [`public${p}`];
  return [p];
}

import { createHash } from "node:crypto";
const sha = (v) => createHash("sha1").update(typeof v === "string" ? v : JSON.stringify(v)).digest("hex").slice(0, 16);
import { readdirSync, statSync } from "node:fs";
const FROM_REF = process.env.INDEXNOW_FROM_REF === "1";
function readText(p) {
  if (FROM_REF) {
    try { return execFileSync("git", ["show", `${BASE_REF}:${p}`], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] }); } catch { return null; }
  }
  return readFileSync(path.join(root, p), "utf8");
}
function fileHash(p) {
  const full = path.join(root, p);
  if (!FROM_REF && !existsSync(full)) return "-";
  if (FROM_REF) {
    let files = [];
    try { files = execFileSync("git", ["ls-tree", "-r", "--name-only", BASE_REF, "--", p], { cwd: root, encoding: "utf8" }).trim().split("\n").filter(Boolean); } catch { files = []; }
    if (files.length > 1 || (files.length === 1 && files[0] !== p)) {
      const gitBlob = (f) => { try { return sha(execFileSync("git", ["show", `${BASE_REF}:${f}`], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] })); } catch { return "-"; } };
      return sha(files.sort().map((f) => `${f.slice(p.length)}:${gitBlob(f)}`).join("|"));
    }
    const t = readText(p);
    return t === null ? "-" : sha(t);
  }
  if (statSync(full).isDirectory()) {
    return sha(readdirSync(full).sort().map((f) => `/${f}:${fileHash(path.posix.join(p, f))}`).join("|"));
  }
  const t = readText(p);
  if (t === null) return "-";
  return sha(t);
}

function contentSignatures() {
  const sig = {};
  const date = {};
  const guides = JSON.parse(readText("content/guides-2026-q4.json"));
  const stores = JSON.parse(readText("content/stores.json"));
  const storePages = JSON.parse(readText("content/store-pages.json"));
  const guideBy = new Map(guides.map((g) => [`/guides/${g.slug}`, g]));
  const storeBy = new Map(stores.map((x) => [`/butikker/${x.slug}`, x]));
  const pageBy = new Map(storePages.map((x) => [`/butikker/${x.slug}`, x]));
  const guidesIdx = ["content/guides-2026-q4.json", "components/pages/guides-page.tsx", "components/guides-list-filter.tsx"].map(fileHash).join("|");
  const storeIdx = ["content/stores.json", "app/butikker/page.tsx", "app/butikker/store-browser.tsx"].map(fileHash).join("|");
  const storeTpl = ["app/butikker/[slug]/store-detail.tsx", "app/butikker/[slug]/page.tsx"].map(fileHash).join("|");
  const listSig = sha(stores.map((x) => `${x.slug}:${x.status}:${x.name}`).join(","));
  for (const p of sitemapPaths()) {
    const canonical = canonicalize(`${SITE}${p}`);
    if (!canonical) continue;
    let h = null;
    let d = null;
    if (p === "/butikker") { h = sha(`${storeIdx}|${listSig}`); d = maxDate(...sourcesFor(p).map(worktreeDate)); }
    else if (p.startsWith("/butikker/")) { h = sha(`${storeTpl}|${JSON.stringify(storeBy.get(p) ?? null)}|${JSON.stringify(pageBy.get(p) ?? null)}`); d = maxDate(...sourcesFor(p).map(worktreeDate)); }
    else if (p === "/guides") { h = sha(guidesIdx); d = maxDate(...sourcesFor(p).map(worktreeDate)); }
    else if (p.startsWith("/guides/")) { const g = guideBy.get(p); h = sha(`${JSON.stringify(g ?? null)}`); d = g?.updated ? daDate(g.updated) : null; d = maxDate(d, gitDate("content/guides-2026-q4.json")); }
    else { h = sha(sourcesFor(p).map(fileHash).join("|")); d = maxDate(...sourcesFor(p).map(worktreeDate)); }
    if (sig[canonical] && sig[canonical] !== h) h = sha(`${sig[canonical]}|${h}`);
    sig[canonical] = h;
    date[canonical] = maxDate(date[canonical], d);
  }
  return { sig, date };
}

function readJson(p, fallback) {
  const f = path.join(root, p);
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : fallback;
}

function plan() {
  const { sig, date } = contentSignatures();
  const state = readJson(STATE, { hashes: {}, dates: {} });
  const sitemapCanonical = new Set(Object.keys(sig));
  const pending = Object.keys(sig).filter((u) => !state.hashes?.[u] || state.hashes[u] !== sig[u]).sort();
  return { dates: date, sig, pending, sitemapCanonical };
}

function validate(list, sitemapCanonical) {
  const errors = [];
  const seen = new Set();
  if (!Array.isArray(list)) return ["pending is not a list"];
  if (list.length > sitemapCanonical.size) errors.push("pending larger than sitemap");
  for (const raw of list) {
    const c = canonicalize(raw);
    if (!c) errors.push(`not canonical https: ${raw}`);
    else if (c !== raw) errors.push(`non-canonical: ${raw}`);
    if (seen.has(c)) errors.push(`duplicate: ${c}`);
    seen.add(c);
    if (!sitemapCanonical.has(c)) errors.push(`not in sitemap: ${c}`);
  }
  return errors;
}

function selfTest() {
  const { pending, sitemapCanonical } = plan();
  const checks = [
    ["old/unknown URL blocked", validate([`${SITE}/nonexistent-page`], sitemapCanonical).length > 0],
    ["non-canonical /privacy.html blocked", validate([`${SITE}/privacy.html`], sitemapCanonical).length > 0],
    ["duplicate blocked", validate([pending[0] ?? `${SITE}/`, pending[0] ?? `${SITE}/`], sitemapCanonical).length > 0],
    ["http blocked", validate([`http://www.tilbudjagt.dk/`], sitemapCanonical).length > 0],
    ["foreign host blocked", validate(["https://example.com/"], sitemapCanonical).length > 0],
    ["canonicalize maps /privacy.html → /privacy", canonicalize(`${SITE}/privacy.html`) === `${SITE}/privacy`],
    ["canonicalize keeps /about.html", canonicalize(`${SITE}/about.html`) === `${SITE}/about.html`],
    ["dedupe keeps single canonical", validate([`${SITE}/`, `${SITE}/`], sitemapCanonical).length > 0],
  ];
  let failed = 0;
  for (const [name, ok] of checks) {
    console.log(`${ok ? "PASS" : "FAIL"} ${name}`);
    if (!ok) failed++;
  }
  console.log(`${checks.length - failed}/${checks.length} self-tests passed`);
  process.exit(failed ? 1 : 0);
}

if (args.has("--self-test")) selfTest();

const { dates, sig, pending, sitemapCanonical } = plan();
const errors = validate(pending, sitemapCanonical);

if (args.has("--write-state")) {
  writeFileSync(path.join(root, STATE), `${JSON.stringify({ generatedAt: new Date().toISOString(), base: BASE_REF, hashes: sig, dates }, null, 2)}\n`);
  writeFileSync(path.join(root, PENDING), `${JSON.stringify({ generatedAt: new Date().toISOString(), urls: [] }, null, 2)}\n`);
  console.log(`State written: ${Object.keys(dates).length} canonical URLs. Pending cleared.`);
  process.exit(0);
}
if (args.has("--write-pending")) {
  writeFileSync(path.join(root, PENDING), `${JSON.stringify({ generatedAt: new Date().toISOString(), urls: pending }, null, 2)}\n`);
  console.log(`Pending written: ${pending.length} new/changed URLs.`);
  if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
  process.exit(0);
}
if (args.has("--check")) {
  const committed = readJson(PENDING, { urls: [] }).urls ?? [];
  const committedErrors = validate(committed, sitemapCanonical);
  const same = committed.length === pending.length && committed.every((u, i) => u === pending[i]);
  for (const e of [...committedErrors, ...errors, ...(same ? [] : [`pending file is stale: committed ${committed.length}, computed ${pending.length}`])]) console.error(` - ${e}`);
  if (committedErrors.length || errors.length || !same) {
    console.error("INDEXNOW GATE BLOCKED. Regenerate with: npm run indexnow:plan:write");
    process.exit(1);
  }
  console.log(`IndexNow gate OK: ${committed.length} pending, ${Object.keys(dates).length} canonical sitemap URLs.`);
  process.exit(0);
}

console.log(`Computed pending (${pending.length}):`);
for (const u of pending) console.log(`  ${u}  (${dates[u]})`);
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`Valid: ${Object.keys(dates).length} canonical sitemap URLs. Nothing was sent.`);
