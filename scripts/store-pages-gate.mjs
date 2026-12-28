#!/usr/bin/env node
/**
 * Pre-publish gate for reviewed store detail pages.
 *
 * For every page in content/store-pages.json and every slug in
 * INDEXABLE_STORE_SLUGS, it fails when:
 *   - a store page has no page-specific content (too short, too few sections
 *     or FAQ entries, missing intro, or 12-word text identical to another
 *     store page or to the generic category fallback)
 *   - the page claims a partnership the data cannot back (stores.json must
 *     say status "partner" with an affiliate URL on the partner network)
 *   - a price in the text has no date in the same sentence, or the page's
 *     feed categories / feed data are not in the current price index
 *   - an internal related link (/guides/<slug>, /butikker/<slug>, /tilbud/<slug>)
 *     does not resolve to a real route
 *   - sources are missing or not on the store's own domain, or dated in the
 *     future
 *   - the exact commission rate is shown anywhere on a store page (only
 *     "we may receive a commission" without a rate is allowed)
 *   - the shipping/return table row has no dated fact while the page text
 *     states shipping/return terms with numbers, or its numbers do not occur
 *     in the page text (table and detail section must agree)
 *   - the byline date is labelled as a content check ("Sidst tjekket") while
 *     it only shows when the partner link was checked
 *   - a store page has no dated Kilder section
 *   - the number of store detail pages differs between the indexable list,
 *     the /butikker count label and the prerendered pages in .next/server/app
 *
 * Usage: node scripts/store-pages-gate.mjs [buildDir]
 */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ABSENCE_ATTR, ABSENCE_PHRASE, absenceContradicts, isDealCurrent, storeOfferAbsence } from "../lib/store-offers.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const errors = [];
const fail = (msg) => { if (errors.length < 60) errors.push(msg); };

const pages = JSON.parse(read("content/store-pages.json"));
const stores = JSON.parse(read("content/stores.json"));
const index = JSON.parse(read("content/price-search.json"));
const deals = JSON.parse(read("content/deals.json"));
const coupons = JSON.parse(read("content/coupons.json"));
const couponsMeta = JSON.parse(read("content/coupons-meta.json"));
const MONTH_NAMES = ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"];
// Only codes that may be shown count as offers (same rule as lib/coupons
// ACTIVE_COUPONS): not hidden, verified with a dated source within 7 days.
const VERIFY_MAX_DAYS = 7;
const cphToday = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen" }).format(new Date());
const dayDiff = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
const isVisibleCoupon = (c) => {
  if (c.hidden !== false) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(c.verifiedAt ?? ""))) return false;
  const age = dayDiff(c.verifiedAt, cphToday);
  if (!(age >= 0 && age <= VERIFY_MAX_DAYS)) return false;
  return /^https:\/\//.test(String(c.verifiedSource ?? ""));
};
const couponFor = (slug) => coupons.find((c) => c.slug === slug && isVisibleCoupon(c));
const couponExpired = (c) => {
  const m = /^(\d{1,2})\.\s*([a-zæøå]+)\s*(\d{4})?/i.exec(String(c.expires ?? "").trim());
  if (!m) return false; // «Ingen udløbsdato oplyst», «Løbende»
  const month = MONTH_NAMES.indexOf(m[2].toLowerCase()) + 1;
  if (!month) return false;
  const now = new Date();
  const y = m[3] ? Number(m[3]) : now.getFullYear();
  return new Date(Date.UTC(y, month - 1, Number(m[1]) + 1)) <= new Date(today + "T00:00:00Z");
};
const storeBySlug = new Map(stores.map((s) => [s.slug, s]));

const indexableSrc = read("lib/indexable-stores.ts");
const indexable = new Set(
  [...indexableSrc.match(/INDEXABLE_STORE_SLUGS = new Set\(\[([\s\S]*?)\]\)/)[1].matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]),
);

// Guide slugs from both guide sources.
const guideSlugs = new Set([
  ...[...read("lib/guides.ts").matchAll(/slug:\s*"([a-z0-9-]+)"/g)].map((m) => m[1]),
  ...JSON.parse(read("content/guides-2026-q4.json")).map((g) => g.slug),
]);
const dealCategorySlugs = new Set(
  [...read("lib/deal-categories.ts").matchAll(/slug:\s*"([a-z0-9-]+)"/g)].map((m) => m[1]),
);

const words = (s) => String(s ?? "").split(/\s+/).filter(Boolean).length;
const MONTHS = "januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december";
const DATE = new RegExp(`\\d{1,2}\\.\\s*(${MONTHS})\\s*\\d{4}`, "i");
const PRICE = /\d[\d.]*\s*kr\b/i;
const PARTNERSHIP_CLAIM = /(godkendt partneraftale|partneraftale med|har en aftale med)/i;

const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen" }).format(new Date());
void couponsMeta;
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9æøå ]+/g, " ").replace(/\s+/g, " ").trim();
const shingles = (text, n = 12) => {
  const w = norm(text).split(" ").filter(Boolean);
  const out = new Set();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" "));
  return out;
};
const textOf = (p) => [p.title, p.description, p.h1, p.intro, ...(p.sections ?? []).flatMap((s) => [s.heading, s.body, ...(s.bullets ?? [])]), ...(p.faq ?? []).flatMap((f) => [f.question, f.answer])].join(" ");
const stringsOf = (p) => [p.description, p.h1, p.intro, ...(p.sections ?? []).flatMap((s) => [s.heading, s.body, ...(s.bullets ?? [])]), ...(p.faq ?? []).flatMap((f) => [f.question, f.answer])].filter(Boolean);

// Feed rows per store slug.
const feedRows = index.items ?? [];
const feedCats = new Map();
for (const row of feedRows) {
  if (!feedCats.has(row[0])) feedCats.set(row[0], new Map());
  const cats = feedCats.get(row[0]);
  const c = row[6] || "Katalog";
  cats.set(c, (cats.get(c) ?? 0) + 1);
}
const dealsBySlug = new Map();
for (const d of deals) dealsBySlug.set(d.storeSlug, [...(dealsBySlug.get(d.storeSlug) ?? []), d]);

// --- Commission rate, shipping table and date-label rules (batch 3) ---
const RATE_PATTERNS = [
  /\d+(?:[.,]\d+)?\s*%\s*af\s+købet/i,
  /\d+(?:[.,]\d+)?\s*%\s*of\s+the\s+purchase/i,
  /\d+(?:[.,]\d+)?\s*%\s*من\s+قيمة\s+الشراء/,
  /provisionssats(?:en)?\s+er\s+\d/i,
  /commission\s+(?:rate|of)\s+\d+(?:[.,]\d+)?\s*%/i,
];
const SHIPPING_CLAIM = /(fragt|fragten|levering|leveres|returret|returfragt|fortrydelsesret)[^.]{0,80}\d|\d[^.]{0,60}(hverdage|dages? retur|dages? tilfredshedsgaranti)[^.]{0,60}(fragt|levering|retur|garanti)/i;
const digitsOf = (s) => (String(s ?? "").match(/\d+(?:[.,]\d+)?/g) ?? []).map((d) => d.replace(",", "."));
function checkRenderedSources() {
  const files = [
    "lib/store-seo-content.ts",
    "lib/store-seo-fallback.ts",
    "lib/store-deep-content.ts",
    "content/store-pages.json",
    "components/store-seo-content.tsx",
    "app/butikker/[slug]/store-detail.tsx",
  ];
  for (const f of files) {
    const src = read(f);
    for (const re of RATE_PATTERNS) {
      const m = re.exec(src);
      if (m) fail(`${f}: shows an exact commission rate: «${m[0]}»`);
    }
    if (f.startsWith("app/butikker") || f.startsWith("components/") || f.startsWith("lib/store-seo")) {
      if (/getStoreCommission\(/.test(src)) fail(`${f}: uses getStoreCommission in visitor-facing content (rates are internal only)`);
    }
  }
  const detail = read("app/butikker/[slug]/store-detail.tsx");
  if (!/infoSetLabel/.test(detail) || !/linkCheckedLabel/.test(detail)) fail("store-detail.tsx: byline no longer distinguishes «Butiksinfo set» from «Partnerlink tjekket»");
  if (/t\.lastChecked/.test(detail.split("<p className=\"guide-updated\">")[1]?.split("</p>")[0] ?? "")) fail("store-detail.tsx: byline still labels a link-check date as a content check");
  if (!/sourceVisited=\{sourceVisited\}/.test(read("app/butikker/[slug]/page.tsx"))) fail("app/butikker/[slug]/page.tsx: does not pass the latest source visit date to the byline");
}
function checkShipping(where, pageText, shipping) {
  if (shipping) {
    const text = String(pageText);
    for (const d of digitsOf(shipping.text)) {
      if (!new RegExp(`(^|[^\\d.,])${d.replace(".", "[.,]")}([^\\d]|$)`).test(text)) {
        fail(`${where}: shipping row number ${d} («${shipping.text.slice(0, 80)}…») does not occur in the page text (table and detail section disagree)`);
      }
    }
    if (shipping.set > today) fail(`${where}: shipping row dated in the future (${shipping.set})`);
    const visited = (shipping.visited ?? []);
    void visited;
  } else if (SHIPPING_CLAIM.test(pageText)) {
    const m = SHIPPING_CLAIM.exec(pageText);
    fail(`${where}: text states shipping/return terms («${m[0].slice(0, 90)}»), but the table row has no dated shipping fact (contradiction)`);
  }
}
checkRenderedSources();

const pageShingles = [];
const requiredAbsence = new Map();
for (const p of pages) {
  const where = `store-pages.json:${p.slug}`;
  const store = storeBySlug.get(p.slug);
  if (!store) { fail(`${where}: no store in stores.json`); continue; }
  if (!indexable.has(p.slug)) fail(`${where}: not in INDEXABLE_STORE_SLUGS, so the page would not be published`);

  // 1. Page-specific content.
  const w = words(textOf(p));
  if (w < 220) fail(`${where}: only ${w} words of page content (min 220)`);
  if ((p.sections ?? []).length < 3) fail(`${where}: fewer than 3 sections`);
  if ((p.faq ?? []).length < 3) fail(`${where}: fewer than 3 FAQ entries`);
  if (!p.intro || words(p.intro) < 35) fail(`${where}: intro missing or too short`);
  if (!norm(p.intro).includes(norm(store.name).replace(/[^a-z]/g, "") ? norm(store.name) : store.slug)) fail(`${where}: intro does not name the store`);
  const own = shingles(textOf(p));
  for (const other of pageShingles) {
    const shared = [...own].filter((s) => other.set.has(s));
    if (shared.length > 0) fail(`${where}: shares 12-word text with ${other.slug}: «${shared[0]}»`);
  }
  pageShingles.push({ slug: p.slug, set: own });

  // 2. Partnership claims must be backed by the data.
  const partner = store.status === "partner" && Boolean(store.affiliateUrl);
  if (PARTNERSHIP_CLAIM.test(textOf(p)) && !partner) fail(`${where}: claims a partnership, but stores.json is not an approved partner with an affiliate URL`);

  // 3. Prices in prose need a date in the same sentence.
  for (const s of stringsOf(p)) {
    if (PRICE.test(s) && !DATE.test(s)) fail(`${where}: price without date: «${s.slice(0, 110)}…»`);
  }

  // 4. Feed claims: store must have real feed rows and at least two of the
  //    categories named in the page must still exist in the price index.
  const rows = feedRows.filter((r) => r[0] === p.slug);
  const coupon = couponFor(p.slug);
  if (partner && coupon && couponExpired(coupon)) fail(`${where}: coupon «${coupon.code}» is expired (${coupon.expires}) but still on the store page`);
  if (coupon && !/partner-ads\.com\/dk\/klikbanner\.php\?partnerid=58143/.test(coupon.url)) fail(`${where}: coupon link is not the approved partner tracking link`);
  // A partner page may have fewer than 3 feed rows only when it has no current
  // deal and no active coupon – then the page renders the dated absence notice
  // (same condition as the absence block below) instead of pretending to show offers.
  const hasCurrentDeal = (dealsBySlug.get(p.slug) ?? []).some((d) => isDealCurrent(d, new Date(), today));
  const hasCurrentCoupon = Boolean(coupon) && !couponExpired(coupon);
  if (partner && rows.length < 3 && !hasCurrentCoupon && hasCurrentDeal) fail(`${where}: store is a partner with a dated deal but only ${rows.length} feed rows in price-search.json and no official coupon`);
  const cats = feedCats.get(p.slug) ?? new Map();
  const named = (p.feedCategories ?? []).filter((c) => [...cats.keys()].some((k) => k === c || k.startsWith(`${c} >`) || k.startsWith(`${c} `)));
  const catKeys = [...cats.keys()];
  const needCats = Math.min(2, Math.max(1, new Set(catKeys.map((k) => k.split(" > ")[0])).size));
  if (partner && rows.length >= 3 && named.length < needCats) fail(`${where}: fewer than ${needCats} of the named feed categories exist in price-search.json (${(p.feedCategories ?? []).join(" | ")}; feed has ${catKeys.join(" | ")})`);

  // 5. Related links resolve.
  for (const link of p.related ?? []) {
    const m = /^\/(guides|butikker|tilbud)\/([a-z0-9-]+)$/.exec(link.href ?? "");
    if (!m) continue;
    if (m[1] === "guides" && !guideSlugs.has(m[2])) fail(`${where}: related guide ${link.href} does not exist`);
    if (m[1] === "butikker" && !indexable.has(m[2])) fail(`${where}: related store ${link.href} is not an indexable store page`);
    if (m[1] === "tilbud" && !dealCategorySlugs.has(m[2])) fail(`${where}: related category ${link.href} does not exist`);
  }

  // 6. Sources: own domain, not in the future.
  const site = host(store.website);
  if (!(p.sources ?? []).length) fail(`${where}: no dated source`);
  for (const src of p.sources ?? []) {
    if (!/^https:\/\//.test(src.url)) fail(`${where}: source is not https: ${src.url}`);
    if (host(src.url) !== site) fail(`${where}: source ${host(src.url)} is not the store's own site (${site})`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(src.visited) || src.visited > today) fail(`${where}: source visit date invalid or in the future: ${src.visited}`);
  }
  if (p.shipping) {
    const latest = (p.sources ?? []).map((x) => x.visited).sort().at(-1);
    if (latest && p.shipping.set !== latest) fail(`${where}: shipping row dated ${p.shipping.set}, but the latest source visit is ${latest}`);
  }
  checkShipping(where, textOf(p), p.shipping);
  // Optional partner store without a dated deal and without an active coupon
  // (Care Copenhagen, 24 Dec 2026: this blocked every scheduled refresh). The
  // reviewed data must not claim offers; the rendered page must show the
  // absence paragraph; when a deal or coupon exists, absence text is a
  // contradiction and fails.
  // Every partner store page renders the same condition (store-detail.tsx),
  // independent of the number of feed rows.
  if (partner) {
    const offerState = {
      // Same 48h freshness rule as getDealsByStore (lib/deals.ts): a deal older
      // than the app's freshness window is not a current offer.
      hasDatedDeal: (dealsBySlug.get(p.slug) ?? []).some((d) => isDealCurrent(d, new Date(), today)),
      hasActiveCoupon: Boolean(coupon) && !couponExpired(coupon),
    };
    const absence = storeOfferAbsence({ slug: p.slug, name: store.name, partner, ...offerState });
    if (absenceContradicts(textOf(p), offerState)) fail(`${where}: says «${ABSENCE_PHRASE}», but deals.json or coupons.json has a current offer for this store`);
    if (absence) {
      requiredAbsence.set(p.slug, absence);
      if (/-\s*\d+(?:[.,]\d+)?\s*kr/i.test(textOf(p))) fail(`${where}: shows a price while it has no dated offer`);
    }
  }
}


// Reviewed entries in lib/store-seo-content.ts (before this batch) are parsed
// with a brace counter so existing pages are checked without changing them.
function tsReviewedEntries() {
  const src = read("lib/store-seo-content.ts");
  const start = src.indexOf("const CONTENT: Record<string, StoreSeoContent> = {");
  const body = src.slice(start);
  const out = new Map();
  const keyRe = /\n  "?([a-z0-9-]+)"?: \{/g;
  let m;
  while ((m = keyRe.exec(body))) {
    let i = m.index + m[0].length - 1;
    let depth = 0;
    for (; i < body.length; i++) {
      if (body[i] === "{") depth++;
      else if (body[i] === "}") { depth--; if (depth === 0) break; }
    }
    const chunk = body.slice(m.index, i + 1);
    const text = chunk.replace(/\b[a-z][A-Za-z]*:\s*/g, "").replace(/[{}[\]()",]/g, " ");
    const ship = /shipping:\s*\{\s*text:\s*"((?:[^"\\]|\\.)*)"\s*,\s*set:\s*"(\d{4}-\d{2}-\d{2})"/.exec(chunk);
    const sources = [...chunk.matchAll(/\{\s*label:\s*"([^"]+)",\s*url:\s*"([^"]+)",\s*visited:\s*"(\d{4}-\d{2}-\d{2})"\s*\}/g)]
      .map((m) => ({ label: m[1], url: m[2], visited: m[3] }));
    out.set(m[1], {
      words: words(text),
      sections: (chunk.match(/heading:/g) ?? []).length,
      faq: (chunk.match(/question:/g) ?? []).length,
      text,
      shipping: ship ? { text: ship[1], set: ship[2] } : null,
      sources,
    });
  }
  return out;
}
const tsEntries = tsReviewedEntries();

// 7. Every indexable store needs a reviewed page with page-specific content.
for (const slug of indexable) {
  if (pages.some((p) => p.slug === slug)) continue;
  const ts = tsEntries.get(slug);
  if (!ts) { fail(`indexable store ${slug} has no reviewed page content`); continue; }
  if (ts.words < 200) fail(`lib/store-seo-content.ts:${slug}: only ${ts.words} words`);
  if (ts.sections < 3) fail(`lib/store-seo-content.ts:${slug}: fewer than 3 sections`);
  if (ts.faq < 3) fail(`lib/store-seo-content.ts:${slug}: fewer than 3 FAQ entries`);
  const site = host(storeBySlug.get(slug)?.website ?? "");
  if (ts.sources.length === 0) fail(`lib/store-seo-content.ts:${slug}: no dated Kilder source`);
  for (const src of ts.sources) {
    if (!/^https:\/\//.test(src.url)) fail(`lib/store-seo-content.ts:${slug}: source is not https: ${src.url}`);
    if (host(src.url) !== site) fail(`lib/store-seo-content.ts:${slug}: source ${host(src.url)} is not the store's own site (${site})`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(src.visited) || src.visited > today) fail(`lib/store-seo-content.ts:${slug}: source visit date invalid or in the future: ${src.visited}`);
  }
  if (ts.shipping) {
    const latest = ts.sources.map((x) => x.visited).sort().at(-1);
    if (ts.shipping.set !== latest) fail(`lib/store-seo-content.ts:${slug}: shipping row dated ${ts.shipping.set}, but the latest source visit is ${latest}`);
  }
  checkShipping(`lib/store-seo-content.ts:${slug}`, ts.text, ts.shipping);
}

// 8. Counts must agree.
const butikkerPage = read("app/butikker/page.tsx");
if (!butikkerPage.includes("{INDEXABLE_STORE_SLUGS.size}")) fail("app/butikker/page.tsx no longer prints INDEXABLE_STORE_SLUGS.size as the detail-page count");
const sitemap = read("app/sitemap.ts");
if (!/isIndexableStore|INDEXABLE_STORE_SLUGS/.test(sitemap)) fail("app/sitemap.ts no longer uses the indexable store list");
const detailPage = read("app/butikker/[slug]/page.tsx");
if (!detailPage.includes("isIndexableStore(store.slug)")) fail("store detail route no longer gates on isIndexableStore");

const buildDir = process.argv[2] ?? ".next/server/app";
if (requiredAbsence.size && !existsSync(path.join(root, buildDir, "butikker"))) {
  fail(`no build in ${buildDir}/butikker: the absence notice for ${[...requiredAbsence.keys()].join(", ")} cannot be verified (run npm run build first)`);
}
if (existsSync(path.join(root, buildDir, "butikker"))) {
  const dir = path.join(root, buildDir, "butikker");
  const built = readdirSync(dir).filter((n) => n.endsWith(".html") && statSync(path.join(dir, n)).isFile()).map((n) => n.replace(/\.html$/, ""));
  const builtSet = new Set(built);
  for (const slug of indexable) if (!builtSet.has(slug)) fail(`prerendered store page missing for ${slug} (${buildDir}/butikker/${slug}.html)`);
  for (const slug of builtSet) if (!indexable.has(slug)) fail(`prerendered store page ${slug} is not in INDEXABLE_STORE_SLUGS`);
  for (const slug of builtSet) {
    const html = readFileSync(path.join(dir, `${slug}.html`), "utf8").replace(/<!-- -->/g, "");
    for (const re of RATE_PATTERNS) {
      const m = re.exec(html);
      if (m) fail(`built page /butikker/${slug}: shows an exact commission rate: «${m[0]}»`);
    }
    if (!/<h2>Kilder<\/h2>/.test(html)) fail(`built page /butikker/${slug}: no Kilder section`);
    if (!/Butiksinfo set|Partnerlink tjekket/.test(html)) fail(`built page /butikker/${slug}: byline has no dated «Butiksinfo set» / «Partnerlink tjekket» label`);
    const byline = /<p class="guide-updated">([\s\S]*?)<\/p>/.exec(html)?.[1] ?? "";
    if (/Sidst tjekket|Sidst kontrolleret|Sidste tjek/.test(byline)) fail(`built page /butikker/${slug}: byline says «Sidst tjekket <date>» (a link-check date presented as a content check)`);
    const marker = new RegExp(`${ABSENCE_ATTR}="${slug}"`);
    // Same state for reviewed entries (lib/store-seo-content.ts) and
    // content/store-pages.json entries.
    const bStore = storeBySlug.get(slug);
    const bPartner = bStore?.status === "partner" && Boolean(bStore.affiliateUrl);
    const bCoupon = couponFor(slug);
    const bState = {
      hasDatedDeal: (dealsBySlug.get(slug) ?? []).some((d) => isDealCurrent(d, new Date(), today)),
      hasActiveCoupon: Boolean(bCoupon) && !couponExpired(bCoupon),
    };
    const bNeedsAbsence = storeOfferAbsence({ slug, name: bStore?.name ?? slug, partner: bPartner, ...bState });
    if (bNeedsAbsence) requiredAbsence.set(slug, bNeedsAbsence);
    if (bNeedsAbsence) {
      if (!marker.test(html) || !html.includes(ABSENCE_PHRASE)) fail(`built page /butikker/${slug}: no dated offer and no coupon, but the «${ABSENCE_PHRASE}» absence paragraph is missing`);
    } else if (marker.test(html)) {
      fail(`built page /butikker/${slug}: shows the absence paragraph although a current offer or coupon exists`);
    }
  }
  const idxHtml = path.join(dir, "..", "butikker.html");
  if (existsSync(idxHtml)) {
    const html = readFileSync(idxHtml, "utf8");
    const m = /<strong>(\d+)<\/strong>[\s\S]{0,80}?har en\s*<strong>?uddybende|(\d+)\s*(?:<!-- -->)?\s*har en\s*(?:<!-- -->)?\s*uddybende/.exec(html);
    const shown = m ? Number(m[1] ?? m[2]) : null;
    if (shown === null) fail("could not read the detail-page count from the built /butikker page");
    else if (shown !== indexable.size) fail(`built /butikker page shows ${shown} detail pages, but ${indexable.size} are published`);
  }
}

if (errors.length) {
  console.error("STORE PAGES GATE BLOCKED:\n - " + errors.join("\n - "));
  process.exit(1);
}
console.log(`STORE PAGES GATE OK: ${pages.length} reviewed pages, ${indexable.size} indexable store pages with unique dated content, coupons dated, counts agree`);
