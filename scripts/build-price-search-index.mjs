#!/usr/bin/env node
/**
 * Build the product search index for the price comparison search box.
 *
 * Every row is read live from an approved Partner-ads feed at build time:
 * name, real price (nypris), real stock flag, one tracking URL, the exact
 * feed-read time (checkedAt) and the source feed id. Nothing is invented.
 * Out-of-stock rows are dropped. The guard refuses to write an empty or
 * thin index, or one without fresh timestamps.
 *
 * Usage: node scripts/build-price-search-index.mjs [--write]
 * Exit codes: 0 = index written (with --write) or dry run ok; 1 = guard failed.
 */
import { priceReadAt } from "./lib/price-read.mjs";
import { writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanFeedTitle, isBlockedProduct, normalizeCategory, titleIssue } from "./product-policy.mjs";
import { isRetiredProduct } from "./retired-affiliates.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const WRITE = process.argv.includes("--write");
const PARTNER = 58143;
const UA = "TilbudJagt/1.0 (support@tilbudjagt.dk)";
const MIN_ITEMS = 300;
const MIN_STORES = 5;

const FEEDS = [
  { slug: "proshop", store: "Proshop", bannerid: "67757", feedid: "1399", max: 1600 },
  { slug: "gucca", store: "Gucca.dk", bannerid: "94931", feedid: "2573", max: 1600 },
  { slug: "okologisk-supermarked", store: "Økologisk-Supermarked", bannerid: "99972", feedid: "2863", max: 800 },
  { slug: "offi", store: "Offi", bannerid: "118192", feedid: "4459", max: 800 },
  { slug: "din-printer", store: "Din printer", bannerid: "114765", feedid: "4077", max: 800 },
  { slug: "bymoller", store: "ByMøller", bannerid: "115965", feedid: "4222", max: 400 },
  { slug: "soundliving", store: "Soundliving", bannerid: "112626", feedid: "3856", max: 400 },
  { slug: "beauty4me", store: "Beauty4Me", bannerid: "111598", feedid: "3735", max: 400 },
  { slug: "care-copenhagen", store: "Care Copenhagen", bannerid: "117097", feedid: "4338", max: 400 },
  { slug: "hugcare", store: "Hugcare", bannerid: "117150", feedid: "4348", max: 400 },
  { slug: "brusefilteret", store: "Brusefilteret.dk", bannerid: "101304", feedid: "2939", max: 300 },
  { slug: "fit-fun", store: "Fit & Fun", bannerid: "116722", feedid: "4287", max: 400 },
  { slug: "flicks", store: "Flicks", bannerid: "116302", feedid: "4256", max: 300 },
];

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", trade: "™", reg: "®", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", copy: "©", deg: "°", eacute: "é", times: "×" };
const decode = (v) =>
  v.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);

function text(block, tag) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return m
    ? decode(decode(m[1])).replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
    : "";
}
function urlText(block, tag) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return m ? decode(decode(m[1])).replace(/\s+/g, "").trim() : "";
}
function price(v) {
  const n = Number.parseFloat(v.replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
}
function stockOk(v) {
  const s = v.trim().toLowerCase();
  if (!s) return true;
  if (/(out of stock|udsolgt|ikke på lager|ikke paa lager)/.test(s)) return false;
  const n = Number.parseInt(s.replace(/[^0-9]/g, ""), 10);
  return Number.isFinite(n) ? n > 0 : true;
}

async function fetchFeed(feed) {
  const url = `https://www.partner-ads.com/dk/feed_udlaes.php?partnerid=${PARTNER}&bannerid=${feed.bannerid}&feedid=${feed.feedid}`;
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept: "application/xml,text/xml,*/*" },
    signal: AbortSignal.timeout(400_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder("iso-8859-1");
  const checkedAt = priceReadAt();
  const rows = [];
  let buf = "";
  try {
    while (rows.length < feed.max) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      while (rows.length < feed.max) {
        const m = buf.match(/<produkt>[\s\S]*?<\/produkt>/i);
        if (!m) break;
        buf = buf.slice(buf.indexOf(m[0]) + m[0].length);
        const b = m[0];
        const rawName = text(b, "produktnavn");
        const name = cleanFeedTitle(rawName);
        const p = price(text(b, "nypris"));
        const category = normalizeCategory(text(b, "kategorinavn"));
        const merchant = urlText(b, "vareurl");
        if (!name || p <= 0 || !merchant.startsWith("https://") || isBlockedProduct({ name, category }) || isRetiredProduct({ name, store: feed.store ?? feed.slug, url: merchant })) continue;
        if (titleIssue(name)) continue; // repeated or conflicting part codes are never indexed
        if (!stockOk(text(b, "lagerantal"))) continue;
        const tracking = /partner-ads\.com\/dk\/klikbanner\.php/i.test(merchant)
          ? merchant
          : `https://www.partner-ads.com/dk/klikbanner.php?bannerid=${feed.bannerid}&partnerid=${PARTNER}&htmlurl=${encodeURIComponent(merchant)}`;
        rows.push([feed.slug, name.slice(0, 160), p, tracking, checkedAt, `partner-ads:feed:${feed.feedid}`, category]);
      }
      if (buf.length > 2_000_000) buf = buf.slice(-200_000);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return rows;
}

async function main() {
  const items = [];
  const errors = [];
  const stores = {};
  // Parallel fetch (6 at a time) so the daily refresh does not wait for
  // slow feeds one by one. Results keep the FEEDS order.
  const res = new Array(FEEDS.length);
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (next < FEEDS.length) {
      const i = next++;
      try {
        res[i] = await fetchFeed(FEEDS[i]);
        console.log(`${FEEDS[i].slug}: ${res[i].length} in-stock rows`);
      } catch (e) {
        res[i] = null;
        errors.push(`${FEEDS[i].slug}: ${e.message}`);
        console.error(`${FEEDS[i].slug}: ERROR ${e.message}`);
      }
    }
  }));
  if (errors.length === FEEDS.length) { console.error("No successful feed snapshots. Nothing written."); process.exitCode = 1; return; }
  FEEDS.forEach((f, i) => { if (!res[i]) return;  if (res[i]) { items.push(...res[i]); stores[f.slug] = f.store; } });
  const distinct = new Set(items.map((r) => r[0])).size;
  if (items.length < MIN_ITEMS || distinct < MIN_STORES) {
    console.error(`Guard: only ${items.length} rows from ${distinct} stores. Nothing written.`);
    process.exitCode = 1;
    return;
  }
  const checkedAt = items.map((r) => r[4]).sort().reverse()[0];
  const payload = {
    checkedAt,
    source: "partner-ads",
    generator: "scripts/build-price-search-index.mjs",
    stores,
    note: "Priser fra butikkernes feeds. Fragt indgår ikke.",
    // [storeSlug, name, price, trackingUrl, checkedAt, sourceFeed, category]
    items,
    errors,
  };
  console.log(`${items.length} items from ${distinct} stores; checkedAt ${checkedAt}; errors ${errors.length}`);
  if (!WRITE) {
    console.log("DRY RUN: nothing written. Use --write.");
    return;
  }
  await writeFile(resolve(root, "content/price-search.json"), JSON.stringify(payload) + "\n");
  console.log("Wrote content/price-search.json");
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
