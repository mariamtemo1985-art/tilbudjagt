#!/usr/bin/env node
/**
 * Build small, honest price comparisons from the approved Partner-ads feeds.
 *
 * Rules enforced here:
 *  - A cross-store comparison only exists when the SAME product (by exact
 *    name pattern) is found in 2+ stores with a real price today.
 *  - A unit-price comparison only compares the SAME product type in two pack
 *    sizes from ONE store's feed. It is labelled as unit price, never as a
 *    "tilbud" comparison.
 *  - Every row carries the exact feed-read time (checkedAt) and the feed URL
 *    it came from. Nothing is invented.
 *  - If no comparison can be built, exit code 1 and nothing is written.
 *
 * Usage: node scripts/build-price-comparisons.mjs [--write]
 */
import { priceReadAt } from "./lib/price-read.mjs";
import { writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const WRITE = process.argv.includes("--write");
const PARTNER = 58143;
const UA = "TilbudJagt/1.0 (support@tilbudjagt.dk)";

const FEEDS = [
  { slug: "proshop", store: "Proshop", bannerid: "67757", feedid: "1399", max: 1600 },
  { slug: "gucca", store: "Gucca.dk", bannerid: "94931", feedid: "2573", max: 1600 },
  { slug: "okologisk-supermarked", store: "Økologisk-Supermarked", bannerid: "99972", feedid: "2863", max: 800 },
];

// Exact product name patterns, verified against the current feed names.
const CROSS = [
  {
    id: "spejle-aeg",
    title: "Danspil Spejle æg",
    sides: [
      { slug: "proshop", name: /spejle\s*æg/i },
      { slug: "gucca", name: /spejle\s*æg/i },
    ],
  },
  {
    id: "afrikas-stjerne",
    title: "Alga Afrikas Stjerne",
    sides: [
      { slug: "proshop", name: /afrikas\s*stjerne/i },
      { slug: "gucca", name: /afrikas\s*stjerne/i },
    ],
  },
];

// Same product, same brand, two pack sizes in one store feed.
const UNIT = [
  {
    id: "sharpie-jordfarver",
    title: "Sharpie Creative Akryl Paint Marker – Jordfarver (Bullet spids)",
    slug: "proshop",
    unitLabel: "stk",
    variants: [
      { label: "12 stk", qty: 12, name: /sharpie creative akryl paint marker.*jordfarver.*12\s*stk/i },
      { label: "5 stk", qty: 5, name: /sharpie creative akryl paint marker.*jordfarver.*5\s*stk/i },
    ],
  },
];

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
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
  return Number.isFinite(n) ? n : 0;
}
function stockOk(v) {
  const s = v.trim().toLowerCase();
  if (!s) return true;
  if (/(out of stock|udsolgt|ikke på lager|ikke paa lager)/.test(s)) return false;
  const n = Number.parseInt(s.replace(/[^0-9]/g, ""), 10);
  return Number.isFinite(n) ? n > 0 : true;
}
const round2 = (n) => Math.round(n * 100) / 100;

async function fetchFeed(feed) {
  const url = `https://www.partner-ads.com/dk/feed_udlaes.php?partnerid=${PARTNER}&bannerid=${feed.bannerid}&feedid=${feed.feedid}`;
  const res = await fetch(url, { headers: { "user-agent": UA, accept: "application/xml,text/xml,*/*" }, signal: AbortSignal.timeout(300_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder("iso-8859-1");
  const items = [];
  let buf = "";
  let scanned = 0;
  try {
    while (items.length < feed.max) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      while (items.length < feed.max) {
        const m = buf.match(/<produkt>[\s\S]*?<\/produkt>/i);
        if (!m) break;
        buf = buf.slice(buf.indexOf(m[0]) + m[0].length);
        scanned += 1;
        const b = m[0];
        const name = text(b, "produktnavn");
        const newPrice = price(text(b, "nypris"));
        const oldPrice = price(text(b, "glpris"));
        const merchant = urlText(b, "vareurl");
        if (!name || newPrice <= 0 || !merchant.startsWith("https://")) continue;
        const tracking = /partner-ads\.com\/dk\/klikbanner\.php/i.test(merchant)
          ? merchant
          : `https://www.partner-ads.com/dk/klikbanner.php?bannerid=${feed.bannerid}&partnerid=${PARTNER}&htmlurl=${encodeURIComponent(merchant)}`;
        items.push({
          store: feed.store,
          storeSlug: feed.slug,
          name,
          price: round2(newPrice),
          oldPrice: round2(oldPrice),
          stock: stockOk(text(b, "lagerantal")),
          url: tracking,
          checkedAt: priceReadAt(),
          sourceFeed: `partner-ads:feed:${feed.feedid}`,
        });
      }
      if (buf.length > 2_000_000) buf = buf.slice(-200_000);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return { items, scanned };
}

async function main() {
  const byFeed = {};
  const errors = [];
  // Parallel fetch (6 at a time); results keep the FEEDS order.
  const res = new Array(FEEDS.length);
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (next < FEEDS.length) {
      const i = next++;
      try {
        res[i] = await fetchFeed(FEEDS[i]);
        console.log(`${FEEDS[i].slug}: ${res[i].items.length} feed rows read`);
      } catch (e) {
        res[i] = null;
        errors.push(`${FEEDS[i].slug}: ${e.message}`);
        console.error(`${FEEDS[i].slug}: ERROR ${e.message}`);
      }
    }
  }));
  FEEDS.forEach((f, i) => { byFeed[f.slug] = res[i]?.items ?? []; });

  const comparisons = [];
  for (const c of CROSS) {
    const rows = [];
    for (const side of c.sides) {
      const items = byFeed[side.slug] || [];
      const hit = items.find((i) => side.name.test(i.name) && i.stock);
      if (hit) rows.push({ ...hit, matchedName: hit.name });
    }
    const stores = new Set(rows.map((r) => r.store));
    if (stores.size >= 2) {
      comparisons.push({
        kind: "cross-store",
        id: c.id,
        title: c.title,
        rows: rows.map((r) => ({ store: r.store, name: r.name, price: r.price, oldPrice: r.oldPrice, url: r.url, checkedAt: r.checkedAt, sourceFeed: r.sourceFeed })),
        lowest: rows.reduce((a, b) => (b.price < a.price ? b : a)),
      });
    } else {
      console.log(`skip ${c.id}: only ${stores.size} store(s) matched`);
    }
  }

  const unit = [];
  for (const u of UNIT) {
    const rows = [];
    for (const v of u.variants) {
      const items = byFeed[u.slug] || [];
      const hit = items.find((i) => v.name.test(i.name) && i.stock);
      if (hit) rows.push({ label: v.label, qty: v.qty, name: hit.name, price: hit.price, unitPrice: round2(hit.price / v.qty), unitLabel: u.unitLabel, url: hit.url, checkedAt: hit.checkedAt, sourceFeed: hit.sourceFeed });
    }
    if (rows.length === u.variants.length) unit.push({ kind: "unit-price", id: u.id, title: u.title, store: FEEDS.find((f) => f.slug === u.slug).store, rows });
  }

  if (comparisons.length + unit.length === 0) {
    console.error("No real comparison could be built. Nothing written.");
    process.exitCode = 1;
    return;
  }
  const payload = {
    checkedAt: priceReadAt(),
    source: "partner-ads",
    generator: "scripts/build-price-comparisons.mjs",
    comparisons,
    unit,
    errors,
  };
  console.log(`cross-store comparisons: ${comparisons.length}; unit-price comparisons: ${unit.length}; errors: ${errors.length}`);
  for (const c of comparisons) console.log(`- ${c.id}:`, c.rows.map((r) => `${r.store} ${r.price}`).join(" vs "));
  for (const u of unit) console.log(`- ${u.id}:`, u.rows.map((r) => `${r.label} ${r.price} (${r.unitPrice}/${r.unitLabel})`).join(" vs "));
  if (!WRITE) {
    console.log("DRY RUN: nothing written. Use --write.");
    return;
  }
  await writeFile(resolve(root, "content/price-comparisons.json"), JSON.stringify(payload, null, 2) + "\n");
  console.log("Wrote content/price-comparisons.json");
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
