#!/usr/bin/env node
/**
 * Round 21 static gate (1 Jan 2027, whole-site audit).
 * Every rule fails if its defect comes back. Browser proofs (consent dialog,
 * labels note, year, dates, coupon card titles) run in
 * scripts/check-visual-r18.mjs section 8.
 *
 * 1. Price refresh blocked by an expired coupon (1 Jan 2027, PLASTIKFRI20):
 *    no expired code in content/coupons.json; scripts/expire-coupons.mjs
 *    detects expiry (self-test below); both refresh workflows remove expired
 *    codes before the gates/build.
 * 2. Price read 16.00 vs 16.01: import, price index, comparisons and deals
 *    take one TJ_PRICE_READ set once per workflow; no script stamps its own
 *    clock for price data any more.
 * 3. Footer year ©2026 on static pages vs ©2027 elsewhere: every static page
 *    stamps <span data-tj-year> with the current Copenhagen year and the
 *    updater script is loaded; the Next footer uses Europe/Copenhagen.
 * 4. Contradicting dates on /about.html: one update date per static page,
 *    <time datetime> matching the text, /about.html = 17. december 2026 (same review date as the other legal pages).
 * 5. Store pages: one Danish long date format (lib/da-date.ts) in the store
 *    detail and the method block; no dd.mm.yyyy date in store copy; no store
 *    CVR, phone, address or store e-mail in content/store-pages.json (owner
 *    decision: operator Mariam, Hedensted Kommune, support@tilbudjagt.dk only).
 * 6. Labels «Direkte link»/«Reklamelink» without explanation: the guard
 *    inserts one visible .tj-direct-note while links are gated and removes it
 *    after consent; disclosure texts say «Partnerlink(s)», never «Reklamelink(s):».
 * 7. Consent dialog: theme-aware card in both CSS files (dark overrides),
 *    «Cookiepolitik» outside the clamped paragraph, no «Din/Dit privatliv».
 * 8. Coupon cards: store name is an <h3 class="coupon-store-name">.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { splitExpired } from "./expire-coupons.mjs";
import { priceReadAt } from "./lib/price-read.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const problems = [];
const fail = (msg) => problems.push(msg);
const ok = [];

// ---------- 1. Expired coupons never block the refresh ----------
{
  const coupons = JSON.parse(read("content/coupons.json"));
  const { expired } = splitExpired(coupons);
  if (expired.length) fail(`content/coupons.json still lists expired code(s): ${expired.map((c) => `${c.code} (${c.expires || c.expiresAt})`).join(", ")}`);
  // Self-test: the detector must catch a past and a future code.
  const probe = splitExpired(
    [
      { code: "PAST1", expires: "1. januar 2020" },
      { code: "PAST2", expiresAt: "2020-01-01" },
      { code: "FUT1", expires: "1. januar 2099" },
      { code: "NONE", expires: "Uden udløbsdato" },
    ],
    "2027-01-01",
  );
  if (probe.expired.map((c) => c.code).sort().join(",") !== "PAST1,PAST2" || probe.kept.length !== 2) {
    fail(`expire-coupons self-test failed (detected ${probe.expired.map((c) => c.code).join(",") || "nothing"})`);
  }
  for (const [file, before] of [
    [".github/workflows/product-feed-refresh.yml", "name: Import approved partner feeds"],
    [".github/workflows/deals-refresh.yml", "name: Build dated deals"],
  ]) {
    const wf = read(file);
    const step = wf.indexOf("node scripts/expire-coupons.mjs");
    if (step < 0) fail(`${file}: no step runs scripts/expire-coupons.mjs (an expired code blocks the refresh)`);
    else if (wf.indexOf(before) < 0 || step > wf.indexOf(before)) fail(`${file}: expired codes are not removed before «${before.replace("name: ", "")}»`);
    else if (/name: Remove expired coupon codes\n\s+(if: .*\n\s+)?run: node scripts\/expire-coupons\.mjs --check/.test(wf)) fail(`${file}: refresh only checks for expired codes instead of removing them`);
  }
  if (!problems.length) ok.push(`no expired coupon; expiry step before import (refresh) and before build:deals`);
}

// ---------- 2. One price-read time ----------
{
  for (const file of [
    ".github/workflows/product-feed-refresh.yml",
    ".github/workflows/deals-refresh.yml",
  ]) {
    const wf = read(file);
    const sets = [...wf.matchAll(/TJ_PRICE_READ=\$\(date -u/g)].length;
    if (sets !== 1) fail(`${file}: expected exactly one TJ_PRICE_READ set per run, found ${sets}`);
    const importAt = wf.indexOf("npm run import:feeds");
    const setAt = wf.indexOf('TJ_PRICE_READ=$(date -u');
    if (importAt >= 0 && setAt > importAt) fail(`${file}: TJ_PRICE_READ is set after the import (import would use another minute)`);
    if (setAt >= 0 && !/>> "\$GITHUB_ENV"/.test(wf.slice(setAt, setAt + 160))) fail(`${file}: TJ_PRICE_READ is not exported to GITHUB_ENV`);
  }
  const stampers = ["scripts/import-partner-feeds.mjs", "scripts/build-price-search-index.mjs", "scripts/build-deals-from-feeds.mjs", "scripts/build-price-comparisons.mjs"];
  for (const file of stampers) {
    const src = read(file);
    if (/new Date\(\)\.toISOString\(\)/.test(src)) fail(`${file}: still stamps its own new Date() for price data (16.00 vs 16.01)`);
    if (!/import \{ priceReadAt \} from "\.\/lib\/price-read\.mjs"/.test(src)) fail(`${file}: does not import priceReadAt from ./lib/price-read.mjs`);
    if (!/priceReadAt\(\)/.test(src)) fail(`${file}: never calls priceReadAt()`);
  }
  // Self-test: fixed value wins, invalid value fails loudly, empty = real clock.
  const saved = process.env.TJ_PRICE_READ;
  process.env.TJ_PRICE_READ = "2027-01-01T15:00:00.000Z";
  if (priceReadAt() !== "2027-01-01T15:00:00.000Z") fail("price-read self-test: TJ_PRICE_READ is ignored");
  process.env.TJ_PRICE_READ = "15:00";
  try { priceReadAt(); fail("price-read self-test: invalid TJ_PRICE_READ accepted"); } catch { /* expected */ }
  if (saved === undefined) delete process.env.TJ_PRICE_READ; else process.env.TJ_PRICE_READ = saved;
  if (!problems.some((p) => p.startsWith("TJ_PRICE") || p.includes("price-read") || p.includes("priceReadAt") || p.includes("new Date()"))) {
    ok.push("one TJ_PRICE_READ per workflow; import/index/compare/deals use it");
  }
}

// ---------- 3. Footer year ----------
const cphYear = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Copenhagen", year: "numeric" }).format(new Date());
const staticJs = read("public/js/consent-static.js");
if (!/function stampYear\(\)/.test(staticJs) || !/\[data-tj-year\]/.test(staticJs)) fail("public/js/consent-static.js: footer year updater (data-tj-year) missing");
const htmlFiles = readdirSync(join(root, "public")).filter((n) => n.endsWith(".html")).sort();
const legalSeen = new Map();
for (const name of htmlFiles) {
  const html = read("public/" + name);
  if (!/class="site-static"/.test(html)) continue;
  const m = /<span>© <span data-tj-year>(\d{4})<\/span> TilbudJagt\.dk<\/span>/.exec(html);
  if (!m) fail(`public/${name}: footer year has no <span data-tj-year> (static pages froze at © 2026)`);
  else if (m[1] !== cphYear) fail(`public/${name}: footer year ${m[1]} ≠ current year ${cphYear} in Europe/Copenhagen`);
  if (!/src="\/js\/consent-static\.js"/.test(html)) fail(`public/${name}: consent-static.js (year updater) not loaded`);
  if (/©\s*20\d\d[^<]*TilbudJagt/.test(html.replace(/<span>© <span data-tj-year>\d{4}<\/span> TilbudJagt\.dk<\/span>/, ""))) fail(`public/${name}: hard-coded footer year left`);
}
const footer = read("components/site-footer.tsx");
if (!/Intl\.DateTimeFormat\("en-GB", \{ timeZone: "Europe\/Copenhagen", year: "numeric" \}\)\.format\(new Date\(\)\)/.test(footer)) fail("components/site-footer.tsx: footer year is not the Copenhagen year");
if (!problems.some((p) => p.includes("year"))) ok.push(`footer year ${cphYear} stamped on ${htmlFiles.length} static pages + Copenhagen-based Next footer`);

// ---------- 4. One update date per static page ----------
const MONTHS = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
const DATE_RE = /(\d{1,2})\.\s*(januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december)\s+(\d{4})/gi;
const isoOf = (d, m, y) => `${y}-${String(MONTHS.indexOf(m.toLowerCase()) + 1).padStart(2, "0")}-${String(Number(d)).padStart(2, "0")}`;
for (const name of htmlFiles) {
  const html = read("public/" + name);
  if (!/class="site-static"/.test(html)) continue;
  const main = (/<main\b[\s\S]*?<\/main>/.exec(html) || [html])[0].replace(/<footer\b[\s\S]*$/, "");
  const dates = new Set();
  let dateMentions = 0;
  for (const m of main.matchAll(/<p class="(?:tj-legal-updated|small)">[^<]*?(?:opdateret|Opdateret)[^<]*?(?:<time[^>]*>)?[^<]*?(\d{1,2})\.\s*([a-zæøå]+)\s+(\d{4})/gi)) {
    dateMentions++;
    dates.add(isoOf(m[1], m[2], m[3]));
  }
  // R22: an update date is shown once per page, never twice (about.html showed it twice).
  const updateWords = (main.match(/(?:senest|sidst)\s+opdateret/gi) || []).length;
  if (dateMentions > 1 || updateWords > 1) fail(`public/${name}: update date appears ${Math.max(dateMentions, updateWords)} times (once per page)`);
  if (name === "about.html" && dateMentions !== 1) fail(`public/about.html: expected exactly one update date, found ${dateMentions}`);
  for (const m of main.matchAll(/<time datetime="(\d{4}-\d{2}-\d{2})">(\d{1,2})\.\s*([a-zæøå]+)\s+(\d{4})<\/time>/gi)) {
    if (isoOf(m[2], m[3], m[4]) !== m[1]) fail(`public/${name}: <time datetime="${m[1]}"> does not match its text`);
  }
  if (dates.size > 1) fail(`public/${name}: contradicting update dates (${[...dates].join(", ")})`);
  if (name === "about.html" && (dates.size !== 1 || !dates.has("2026-12-17"))) fail(`public/about.html: update date must be 2026-12-17 (same as the legal pages), found ${[...dates].join(", ") || "none"}`);
  if (["about.html", "contact.html", "privacy.html", "cookies.html", "vilkaar.html"].includes(name) && dates.size === 1) legalSeen.set(name, [...dates][0]);
}
if (legalSeen.size === 5 && new Set(legalSeen.values()).size !== 1) fail(`legal pages carry different review dates: ${[...legalSeen].map(([k, v]) => `${k} ${v}`).join(", ")}`);
if (!problems.some((p) => /opdateret|update dates|<time/.test(p))) ok.push("one update date per static page; /about.html = 17. december 2026");

// ---------- 5. Store pages: Danish dates, no store CVR/phone ----------
const daDate = read("lib/da-date.ts");
if (!/MONTHS = \["januar"/.test(daDate) || !/formatDanishDate/.test(daDate)) fail("lib/da-date.ts: Danish long date formatter missing");
for (const [file, re] of [
  ["app/butikker/[slug]/store-detail.tsx", /formatDanishDate/],
  ["app/butikker/[slug]/page.tsx", /formatDanishDate/],
  ["lib/store-seo-fallback.ts", /formatDanishDate/],
]) {
  if (!re.test(read(file))) fail(`${file}: does not use formatDanishDate (mixed dd.mm.yyyy / long dates)`);
}
if (/padStart\(2, "0"\)\}\.\$\{String\(d\.getUTCMonth/.test(read("app/butikker/[slug]/page.tsx"))) fail("app/butikker/[slug]/page.tsx: numeric dd.mm.yyyy formatter back");
if (!/sourceVisited/.test(read("app/butikker/[slug]/page.tsx")) || !/infoSet: dk\(latest\)/.test(read("app/butikker/[slug]/page.tsx"))) fail("app/butikker/[slug]/page.tsx: «Butiksinfo set» is not the latest of link check and source visit");
const storePages = read("content/store-pages.json");
for (const m of storePages.matchAll(/CVR[ -]?(?:nummer|nr)?[^"]{0,20}\d{8}/gi)) fail(`content/store-pages.json: store CVR number «${m[0]}»`);
if (/CVR-nummer/.test(storePages)) fail("content/store-pages.json: still mentions «CVR-nummer»");
if (/\+45[\s\d]/.test(storePages)) fail("content/store-pages.json: still contains a +45 phone number");
if (/[A-Za-z0-9._%+-]+@(?!tilbudjagt\.dk)[A-Za-z0-9.-]+\.[a-z]{2,}/.test(storePages)) fail("content/store-pages.json: store e-mail address (only support@tilbudjagt.dk is public)");
if (/alle link til/.test(storePages)) fail("content/store-pages.json: «alle link til» (grammar)");
if (/markeret som Reklamelink/.test(storePages)) fail("content/store-pages.json: claims links are «markeret som Reklamelink» while they show «Direkte link» before consent");
if (!problems.some((p) => p.includes("store-pages") || p.includes("da-date") || p.includes("formatDanishDate") || p.includes("Butiksinfo"))) ok.push("store pages use «19. december 2026»; no store CVR/phone/e-mail in copy");

// ---------- 6. Labels: visible note, neutral texts ----------
const guard = read("public/js/affiliate-guard.js");
for (const [what, re] of [
  ["syncNote() helper", /function syncNote\(gated\)/],
  ["note call after gating", /syncNote\(document\.querySelectorAll\('a\[data-tj-gated="1"\]'\)\.length\)/],
  ["note text mentions «Direkte link» and «Reklamelink»", /NOTE = "[^"]*Direkte link[^"]*Reklamelink/],
  ["note points to the cookie settings", /NOTE = "[^"]*cookieindstillingerne/],
  ["note removed when no link is gated", /if \(!gated\) \{ if \(note\) note\.parentNode\.removeChild\(note\); return; \}/],
]) {
  if (!re.test(guard)) fail(`affiliate-guard.js: ${what} missing`);
}
for (const css of ["app/globals.css", "public/css/consent-static.css"]) {
  const s = read(css);
  if (!/\.tj-direct-note\{[^}]*color:#1f3527/.test(s)) fail(`${css}: .tj-direct-note style missing`);
  if (!/@media \(prefers-color-scheme: dark\)\{(?:html:not\(\[data-tj-theme="light"\]\) )?\.tj-direct-note\{[^}]*color:#d7e6dc/.test(s)) fail(`${css}: .tj-direct-note has no dark-mode style`);
}
const textFiles = ["components/pages/rabatkoder-page.tsx", "components/pages/guide-page.tsx", "app/butikker/[slug]/store-detail.tsx"];
if (!/data-affiliate="1"[\s\S]{0,200}tj-reklamelink">Reklamelink/.test(read("components/coupon-directory.tsx"))) fail("components/coupon-directory.tsx: coupon CTA lost its «Reklamelink» label");
for (const file of textFiles) {
  const s = read(file);
  if (/Reklamelinks?:/.test(s)) fail(`${file}: static text «Reklamelink(s):» contradicts the «Direkte link» labels shown before consent`);
  if (!/Partnerlink/.test(s)) fail(`${file}: no neutral «Partnerlink» disclosure`);
}
for (const [file, re] of [
  ["components/pages/rabatkoder-page.tsx", /Før dit cookievalg vises de som »Direkte link«/],
  ["components/pages/guide-page.tsx", /Før dit cookievalg vises de som »Direkte link«/],
  ["app/butikker/[slug]/store-detail.tsx", /Før dit cookievalg vises det som »Direkte link«/],
]) {
  if (!re.test(read(file))) fail(`${file}: does not explain the «Direkte link» label before consent`);
}
if (!problems.some((p) => p.includes("Direkte link") || p.includes("syncNote") || p.includes("tj-direct-note") || p.includes("Reklamelink") || p.includes("Partnerlink"))) ok.push("visible «Direkte link» explanation (guard) + neutral «Partnerlink» texts");

// ---------- 7. Consent dialog ----------
for (const css of ["app/globals.css", "public/css/consent-static.css"]) {
  const s = read(css);
  if (!/@media \(prefers-color-scheme: dark\)\{\s*(?:html:not\(\[data-tj-theme="light"\]\) )?\.tj-consent\{[^}]*--tj-consent-bg:#17211b/.test(s)) fail(`${css}: consent card has no dark-mode colours (white card on dark page)`);
  if (!/\.tj-consent-actions-save\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/.test(s)) fail(`${css}: expanded consent view does not keep all three buttons in a row`);
  if (!/\.tj-consent-more\{/.test(s)) fail(`${css}: .tj-consent-more (policy link outside the clamped paragraph) missing`);
}
const banner = read("components/ConsentBanner.tsx");
if (/tj-consent-body">\s*\{t\.body\}\{" "\}/.test(banner) || !/<p className="tj-consent-more">/.test(banner)) fail("components/ConsentBanner.tsx: «Cookiepolitik» is inside the clamped paragraph");
if (!/onClick=\{\(\) => decide\(true, true\)\}/.test(banner) || !/onClick=\{\(\) => decide\(false, false\)\}/.test(banner)) fail("components/ConsentBanner.tsx: accept/reject missing in a state");
const renderFn = banner.slice(banner.indexOf("<div className={`tj-consent-actions"));
if (!/tj-consent-btn-primary"\s+onClick=\{\(\) => decide\(true, true\)\}/.test(renderFn) || !/tj-consent-btn"\s+onClick=\{\(\) => decide\(false, false\)\}/.test(renderFn) || !/\{t\.save\}/.test(renderFn)) fail("components/ConsentBanner.tsx: expanded view must show Accepter alle, Afvis alle and Gem valg");
const staticActions = /state\.expanded\s*\n?\s*\?\s*`([^`]*)`/.exec(staticJs);
if (!staticActions || !/tj-static-accept">Accepter alle/.test(staticActions[1]) || !/tj-static-reject">Afvis alle/.test(staticActions[1]) || !/tj-static-save">Gem valg/.test(staticActions[1])) fail("consent-static.js: expanded static view must show Accepter alle, Afvis alle and Gem valg");
if (!/<p class="tj-consent-more"><a href="\/cookies.html" class="tj-consent-link">Cookiepolitik<\/a><\/p>/.test(staticJs)) fail("consent-static.js: «Cookiepolitik» is inside the clamped paragraph");
const scan = ["components", "app", "public", "content", "lib"];
const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === "node_modules" ? [] : walk(join(dir, e.name))) : [join(dir, e.name)]));
for (const file of scan.flatMap(walk).filter((f) => /\.(tsx?|js|mjs|html|json)$/.test(f))) {
  const s = read(file);
  if (/\bDin privatliv\b/.test(s)) fail(`${file}: «Din/Dit privatliv» (wrong Danish grammar; use «Dit privatliv» or none)`);
}
if (!problems.some((p) => p.includes("consent") || p.includes("Consent") || p.includes("privatliv") || p.includes("Cookiepolitik"))) ok.push("consent card themed (light+dark), policy link outside clamp, three equal buttons in both states");

// ---------- 8. Coupon card store title ----------
if (!/<h3 className="coupon-store-name">\{coupon\.store\}<\/h3>/.test(read("components/coupon-directory.tsx"))) fail("components/coupon-directory.tsx: coupon card store name is not <h3 class=\"coupon-store-name\">");
if (!/\.coupon-head h3\.coupon-store-name\{/.test(read("app/globals.css"))) fail("app/globals.css: .coupon-store-name style missing");
else ok.push("coupon cards carry the store name as a visible h3");

if (problems.length) {
  console.error(`FAIL: round-21 static gate found ${problems.length} problem(s):`);
  for (const p of problems) console.error(" - " + p);
  process.exit(1);
}
console.log("ROUND 21 STATIC GATE OK:");
for (const line of ok) console.log("  - " + line);
