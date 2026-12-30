#!/usr/bin/env node
/**
 * Round 16 (30 Dec 2026) indexability gate.
 *
 * Runs against a served build (local `next start` or the live site):
 *   BASE_URL=https://www.tilbudjagt.dk node scripts/check-indexable.mjs
 *
 * Fails when:
 *   - robots.txt no longer points at /sitemap.xml or sitemap.xml is not 200;
 *   - a sitemap URL is not 200, or serves meta robots noindex (only indexable,
 *     real pages may be listed);
 *   - /butikker/house-lab or /butikker/soundliving is missing from the sitemap;
 *   - a /butikker/* or /tilbud/* page in the sitemap has less than 300 words of
 *     editorial text (intro, about, tips, FAQ — not product names);
 *   - such a page is mostly template text: fewer than 200 words of its
 *     editorial text do not appear on any other audited page;
 *   - search URLs /?q=… or /butikker?q=… are not server-side noindex, follow,
 *     or the homepage canonical is not the clean homepage URL;
 *   - the clean / itself is noindex.
 */
import { chromium } from "playwright";

const BASE = (process.env.BASE_URL || "http://127.0.0.1:3100").replace(/\/$/, "");
const SITE = "https://www.tilbudjagt.dk";
const MIN_EDITORIAL = 300;
const MIN_UNIQUE = 200;
const fails = [];
const fail = (m) => fails.push(m);
const words = (s) => s.split(/\s+/).filter(Boolean).length;
const norm = (s) => s.toLowerCase().replace(/[^a-zæøå0-9]+/g, " ").trim();

// 1) robots.txt -> sitemap.xml
const robots = await fetch(`${BASE}/robots.txt`);
const robotsText = await robots.text();
if (!robots.ok) fail(`robots.txt HTTP ${robots.status}`);
if (!/^Sitemap:\s*https:\/\/www\.tilbudjagt\.dk\/sitemap\.xml\s*$/m.test(robotsText)) fail("robots.txt does not point at https://www.tilbudjagt.dk/sitemap.xml");
if (!/^Allow:\s*\/\s*$/m.test(robotsText)) fail("robots.txt does not allow crawling of /");
const smRes = await fetch(`${BASE}/sitemap.xml`);
const sm = await smRes.text();
if (!smRes.ok) fail(`sitemap.xml HTTP ${smRes.status}`);
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (locs.length < 40) fail(`sitemap.xml lists only ${locs.length} URLs`);
const dupes = locs.filter((u, i) => locs.indexOf(u) !== i);
if (dupes.length) fail(`sitemap.xml duplicates: ${[...new Set(dupes)].join(", ")}`);
const paths = locs.map((u) => new URL(u).pathname);
for (const must of ["/butikker/house-lab", "/butikker/soundliving"]) if (!paths.includes(must)) fail(`sitemap.xml missing real store page ${must}`);

// 2) server-side search noindex + canonical
const header = async (url) => (await fetch(url, { redirect: "manual" })).headers;
for (const q of ["/?q=kaffe", "/?q=spejl%C3%A6g", "/butikker?q=kaffe"]) {
  const h = await header(BASE + q);
  const tag = (h.get("x-robots-tag") || "").toLowerCase();
  if (!tag.includes("noindex") || !tag.includes("follow")) fail(`${q}: X-Robots-Tag «${tag || "missing"}» (expected noindex, follow)`);
}
const clean = await header(BASE + "/");
if ((clean.get("x-robots-tag") || "").toLowerCase().includes("noindex")) fail("/: clean homepage is served noindex");
const searchHtml = await (await fetch(BASE + "/?q=kaffe")).text();
const canon = /<link rel="canonical" href="([^"]+)"/.exec(searchHtml)?.[1];
if (!canon || canon.replace(/\/$/, "") !== SITE) fail(`/?q=kaffe: canonical is «${canon ?? "missing"}», expected ${SITE}`);

// 3) every sitemap URL is a real, indexable page
const browser = await chromium.launch();
const page = await browser.newPage();
const statuses = {};
for (const u of locs) { try { statuses[u] = (await fetch(u.replace(SITE, BASE), { redirect: "manual" })).status; } catch { statuses[u] = 0; } }
for (const u of locs) {
  const st = statuses[u];
  if (st !== 200) { fail(`sitemap URL ${u.replace(SITE, "")} HTTP ${st}`); continue; }
  const html = await (await fetch(u.replace(SITE, BASE))).text();
  const robotsMeta = /<meta name="robots" content="([^"]*)"/.exec(html)?.[1]?.toLowerCase() || "";
  if (robotsMeta.includes("noindex")) fail(`sitemap lists noindex page ${u.replace(SITE, "")}`);
}

// 4) editorial substance on /butikker/* and /tilbud/* pages
const audited = locs.filter((u) => /\/(butikker|tilbud)\//.test(u));
const editorial = async (url, isStore) => {
  await page.goto(url.replace(SITE, BASE), { waitUntil: "domcontentloaded", timeout: 45000 });
  return page.evaluate((store) => {
    const nodes = store
      ? [...document.querySelectorAll(".store-seo p, .store-seo li, .store-seo summary, .store-seo dd, .partner-status p")]
      : [...document.querySelectorAll(".category-hero .lead, .category-hero p, .category-intro p, .category-intro h2, .category-tip, .category-faq, .category-seo p, .category-seo h2")];
    const blocks = nodes.map((n) => n.innerText.replace(/\s+/g, " ").trim()).filter((t) => t.split(" ").length >= 5);
    return { blocks, main: document.querySelector("main")?.innerText || "" };
  }, isStore);
};
const report = [];
const blocksByPage = new Map();
for (const url of audited) {
  const isStore = url.includes("/butikker/");
  const { blocks, main } = await editorial(url, isStore);
  const total = blocks.reduce((n, b) => n + words(b), 0);
  blocksByPage.set(url, { blocks, total });
  if (total < MIN_EDITORIAL) fail(`${url.replace(SITE, "")}: only ${total} editorial words (min ${MIN_EDITORIAL}) — enrich or make it noindex and drop it from the sitemap`);
  report.push({ url: url.replace(SITE, ""), url_: url, editorial: total, main: words(main) });
}
// template-text detector: 6-word shingles seen on any other audited page
const shingles = (b) => {
  const w = norm(b).split(" ");
  const out = new Set();
  for (let i = 0; i + 6 <= w.length; i++) out.add(w.slice(i, i + 6).join(" "));
  return out;
};
const pageShingles = new Map([...blocksByPage].map(([u, { blocks }]) => [u, new Set(blocks.flatMap((b) => [...shingles(b)]))]));
const seenElsewhere = new Map();
for (const [u, set] of pageShingles) for (const s of set) seenElsewhere.set(s, (seenElsewhere.get(s) || 0) + 1);
for (const [u, { blocks, total }] of blocksByPage) {
  let shared = 0;
  for (const b of blocks) {
    const w = norm(b).split(" ");
    for (let i = 0; i + 6 <= w.length; i++) if ((seenElsewhere.get(w.slice(i, i + 6).join(" ")) || 0) > 1) shared++;
  }
  const unique = Math.max(0, total - shared);
  report.find((r) => r.url_ === u).unique = unique;
  if (total >= MIN_EDITORIAL && unique < MIN_UNIQUE) fail(`${u.replace(SITE, "")}: mostly template text (${unique} unique of ${total} editorial words, min ${MIN_UNIQUE})`);
}
await browser.close();

console.log(`AUDIT ${audited.length} pages (editorial/unique words):`);
for (const r of report.sort((a, b) => a.editorial - b.editorial)) console.log(`  ${String(r.editorial).padStart(4)} / ${String(r.unique).padStart(4)}  ${r.url}`);
if (fails.length) {
  console.error(`INDEXABLE GATE FAIL: ${fails.length} problem(s)`);
  for (const f of fails.slice(0, 80)) console.error(" - " + f);
  process.exit(1);
}
console.log(`INDEXABLE GATE OK (${BASE}): robots.txt -> sitemap.xml (${locs.length} URLs, all 200 and indexable, house-lab + soundliving listed), search ?q noindex,follow + canonical /, ${audited.length} store/category pages with ≥${MIN_EDITORIAL} editorial and ≥${MIN_UNIQUE} unique words`);
