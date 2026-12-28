#!/usr/bin/env node
/**
 * Whole-site pre-publish gate over the prerendered pages.
 *
 * Fails when:
 *   - an indexable page has no <title>, no meta description, or fewer than
 *     150 words of main text (thin/empty page)
 *   - two indexable pages share the same title or meta description
 *   - a rendered internal link points to no prerendered page or public file
 *   - a sitemap URL has no inbound internal link (orphan page)
 *   - the visible store count differs from the declared store list
 *   - a discontinued deal («udgår», «udgået») or an expired coupon is still in
 *     the data, or a coupon link is not the approved partner tracking link
 *   - next.config redirects loop or point to themselves
 *
 * Usage: node scripts/site-pages-gate.mjs [buildDir=.next/server/app]
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const buildDir = path.resolve(root, process.argv[2] ?? ".next/server/app");
const errors = [];
const fail = (m) => { if (errors.length < 60) errors.push(m); };

// Clean static paths that must keep a permanent redirect (2026-12-27: the
// choosing-offers page only exists as .html and the clean path returned 404).
{
  const cfg = readFileSync(path.join(root, "next.config.ts"), "utf8");
  const must = [["/saadan-vaelger-vi-tilbud", "/saadan-vaelger-vi-tilbud.html"]];
  for (const [from, to] of must) {
    const re = new RegExp(`source: "${from.replace(/[/-]/g, (c) => `\\${c}`)}", destination: "${to.replace(/[/.-]/g, (c) => `\\${c}`)}", permanent: true`);
    if (!re.test(cfg)) fail(`next.config.ts: missing permanent redirect ${from} -> ${to}`);
    if (!existsSync(path.join(root, "public", to))) fail(`redirect target public${to} does not exist`);
  }
}

const MIN_WORDS = 150;
const NON_INDEXED = new Set(["/account", "/admin", "/login", "/register", "/vip/velkommen", "/404", "/_not-found"]);
const strip = (s) => s.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();

if (!existsSync(buildDir)) { console.error("site-pages gate: no build in " + buildDir); process.exit(1); }

const pages = new Map();
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (name.endsWith(".html")) {
      let rel = "/" + path.relative(buildDir, full).slice(0, -5);
      if (rel.endsWith("/index")) rel = rel.slice(0, -6) || "/";
      pages.set(rel, full);
    }
  }
};
walk(buildDir);

const norm = (u) => (u !== "/" && u.endsWith("/") ? u.slice(0, -1) : u);
const publicFile = (u) => existsSync(path.join(root, "public", u.replace(/^\//, ""))) || existsSync(path.join(root, "public", `${u.replace(/^\//, "")}/index.html`));
const routeFile = (u) => ["route.js", "route.mjs"].some((f) => existsSync(path.join(buildDir, norm(u).replace(/^\//, ""), f)));
// Clean URLs served by a Next rewrite (next.config.ts rewrites()); keep in
// sync with site-integrity-gate.mjs.
const REWRITES = new Map([["/privacy", "/privacy.html"]]);
const resolves = (u) => pages.has(norm(u)) || publicFile(u) || routeFile(u) || (REWRITES.has(norm(u)) && publicFile(REWRITES.get(norm(u))));

const sitemapFile = path.join(buildDir, "sitemap.xml.body");
// Array.from keeps this working on Node 20 in CI (matchAll returns an iterator
// there; Iterator.prototype.map only exists from Node 22.12).
const sitemap = new Set(
  Array.from(
    (existsSync(sitemapFile) ? readFileSync(sitemapFile, "utf8") : "").matchAll(/<loc>https:\/\/www\.tilbudjagt\.dk([^<]*)<\/loc>/g),
    (m) => norm(m[1] || "/"),
  ),
);

const inbound = new Map();
const titles = new Map();
const descriptions = new Map();
let checked = 0;
for (const [route, file] of pages) {
  const raw = readFileSync(file, "utf8");
  const noBody = raw.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ");
  const robots = (raw.match(/<meta name="robots" content="([^"]*)"/) || [])[1] || "";
  const indexable = !NON_INDEXED.has(route) && !/noindex/.test(robots) && !route.startsWith("/go/") && !route.includes("_not-found") && !route.includes("/404");
  const title = strip((raw.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "");
  const description = ((raw.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "").trim();
  for (const href of new Set(noBody.matchAll(/<a\b[^>]*href="(\/[^"#]*)/g) || [])) {
    const target = href[1].split("?")[0].split("#")[0] || "/";
    if (target.startsWith("//")) continue;
    if (target.startsWith("/_next/") || target.startsWith("/api/")) continue;
    if (!resolves(target)) fail(`broken internal link ${route} -> ${target}`);
    inbound.set(norm(target), (inbound.get(norm(target)) || 0) + 1);
  }
  if (!indexable) continue;
  checked += 1;
  if (!title) fail(`${route}: missing <title>`);
  if (!description) fail(`${route}: missing meta description`);
  const main = noBody.match(/<main[\s\S]*?<\/main>/);
  const words = strip(main ? main[0] : noBody).split(/\s+/).filter(Boolean).length;
  if (words < MIN_WORDS) fail(`${route}: thin page, only ${words} words (min ${MIN_WORDS})`);
  if (title) titles.set(title, [...(titles.get(title) || []), route]);
  if (description) descriptions.set(description, [...(descriptions.get(description) || []), route]);
}

for (const [title, routes] of titles) if (routes.length > 1) fail(`duplicate title on ${routes.join(", ")}: «${title.slice(0, 70)}»`);
for (const [, routes] of descriptions) if (routes.length > 1) fail(`duplicate meta description on ${routes.join(", ")}`);

for (const url of sitemap) {
  if (!resolves(url)) fail(`sitemap lists ${url}, but no such page exists`);
  else if (url !== "/" && pages.has(url) && !inbound.get(url)) fail(`orphan page ${url}: no internal link points to it`);
}

// Visible store count must match the declared list.
const parseSet = (src, name) => {
  const m = src.match(new RegExp(`${name} = new Set\\(\\[([\\s\\S]*?)\\]\\)`));
  return m ? [...m[1].matchAll(/"([a-z0-9-]+)"/g)].map((x) => x[1]) : [];
};
const declared = read("lib/declared-stores.ts");
const setSize = (name) => (name === "INDEXABLE_STORE_SLUGS" ? parseSet(read("lib/indexable-stores.ts"), name) : parseSet(declared, name));
const storesJson = new Set(JSON.parse(read("content/stores.json")).map((s) => s.slug));
const declaredCount = new Set([...setSize("INDEXABLE_STORE_SLUGS"), ...setSize("DECLARED_EXTRA_SLUGS")].filter((s) => storesJson.has(s))).size;
const storesHtml = pages.get("/butikker");
if (storesHtml) {
  const text = strip(readFileSync(storesHtml, "utf8"));
  const shown = Number((text.match(/Her er alle (\d+) butikker/) || [])[1]);
  if (!shown) fail("/butikker: store count sentence missing");
  else if (shown !== declaredCount) fail(`/butikker shows ${shown} stores, declared list has ${declaredCount}`);
}

// Expired or discontinued items must never stay in the data.
const DISCONTINUED = /\(\s*udgå(r|et|ende)?\s*\)|udgået|udsolgt for altid/i;
for (const deal of JSON.parse(read("content/deals.json"))) if (DISCONTINUED.test(deal.title)) fail(`discontinued deal in deals.json: ${deal.title}`);
const MONTHS = ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"];
const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen" }).format(new Date());
for (const coupon of JSON.parse(read("content/coupons.json"))) {
  if (coupon.hidden === true) continue; // hidden codes are not published
  if (!/partner-ads\.com\/dk\/klikbanner\.php\?partnerid=58143/.test(coupon.url || "")) fail(`coupon ${coupon.code} does not use the approved partner link`);
  const m = /(\d{1,2})\.\s*([a-zæøå]+)\s*(\d{4})/i.exec(String(coupon.expires || ""));
  if (m) {
    const month = MONTHS.indexOf(m[2].toLowerCase()) + 1;
    const expiry = `${m[3]}-${String(month).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}`;
    if (month && expiry < today) fail(`expired coupon in coupons.json: ${coupon.code} (${coupon.expires})`);
  }
}

// Redirect sanity in next.config.
const config = ["next.config.mjs", "next.config.js", "next.config.ts"].map((f) => (existsSync(path.join(root, f)) ? read(f) : "")).join("\n");
const redirectPairs = [...config.matchAll(/source:\s*"([^"]+)"[\s\S]{0,120}?destination:\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]);
const dest = new Map(redirectPairs.map(([s, d]) => [s, d]));
for (const [source, target] of redirectPairs) {
  if (source === target) fail(`redirect loops to itself: ${source}`);
  const seen = new Set([source]);
  let next = target;
  while (dest.has(next)) {
    if (seen.has(next)) { fail(`redirect loop: ${source} -> … -> ${next}`); break; }
    seen.add(next);
    next = dest.get(next);
  }
}

if (errors.length) {
  console.error("SITE PAGES GATE BLOCKED:\n - " + errors.join("\n - "));
  process.exit(1);
}
console.log(`SITE PAGES GATE OK: ${pages.size} prerendered pages (${checked} indexable), no thin/duplicate/broken/orphan pages, ${declaredCount} stores declared, ${sitemap.size} sitemap URLs`);
