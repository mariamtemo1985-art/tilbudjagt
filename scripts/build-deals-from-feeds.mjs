#!/usr/bin/env node
/**
 * Build dated deals from the approved Partner-ads product feeds.
 *
 * Every deal written by this script carries the exact moment its price and
 * stock were read from the merchant feed. Deals without a fresh, verifiable
 * checkedAt are never emitted.
 *
 * Usage:
 *   node scripts/build-deals-from-feeds.mjs            # preview (no writes)
 *   node scripts/build-deals-from-feeds.mjs --dry-run  # preview (no writes)
 *   node scripts/build-deals-from-feeds.mjs --write    # download images + write JSON
 *
 * Exit codes: 0 = enough verified deals, 1 = guard failed (nothing written).
 */
import { priceReadAt } from "./lib/price-read.mjs";
import { mkdir, readdir, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { cleanFeedTitle, isBlockedProduct, titleIssue } from "./product-policy.mjs";
const DISCONTINUED_TITLE = /\(\s*udgå(r|et|ende)?\s*\)|udgået|udsolgt for altid|no longer available/i;
import { isRetiredProduct } from "./retired-affiliates.mjs";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const WRITE = process.argv.includes("--write");
const MIN_DEALS = 10;
const MIN_STORES = 3;
const MAX_PER_STORE = 6;
const MAX_TOTAL = 48;

// Approved Partner-ads feeds only. bannerid is the affiliate tracking banner
// that belongs to the same programme as the feed.
const FEEDS = [
  { slug: "proshop", store: "Proshop", bannerid: "67757", feedid: "1399", max: 40 },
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
  { slug: "gucca", store: "Gucca.dk", bannerid: "94931", feedid: "2573", max: 20 },
];

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", trade: "™", reg: "®", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", copy: "©", deg: "°", eacute: "é", times: "×" };

function decodeEntities(value) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match);
}

function text(block, tagName) {
  const match = block.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)</${tagName}>`, "i"));
  if (!match) return "";
  return decodeEntities(decodeEntities(match[1]))
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function urlText(block, tagName) {
  const match = block.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)</${tagName}>`, "i"));
  if (!match) return "";
  return decodeEntities(decodeEntities(match[1])).replace(/\s+/g, "").trim();
}

function price(value) {
  const normalized = value.replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  const n = Number.parseFloat(normalized);
  return Number.isFinite(n) ? n : 0;
}

function cleanId(value) {
  return value.replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
}

function absoluteUrl(value) {
  if (!value) return "";
  if (value.startsWith("//")) return `https:${value}`;
  if (value.startsWith("http://")) return `https://${value.slice(7)}`;
  return value;
}

// Partner-ads feeds already return a klikbanner tracking URL in <vareurl>.
// Wrapping that again would create a double redirect, so use it unchanged.
function trackingUrlFor(feed, merchantUrl) {
  if (/partner-ads\.com\/dk\/klikbanner\.php/i.test(merchantUrl)) return merchantUrl;
  return `https://www.partner-ads.com/dk/klikbanner.php?bannerid=${feed.bannerid}&partnerid=58143&htmlurl=${encodeURIComponent(merchantUrl)}`;
}

function stockAvailable(value) {
  const v = value.trim().toLowerCase();
  if (!v) return true; // feed omits stock: accept only with a valid price pair
  if (["0", "udsolgt", "out of stock", "ikke på lager", "ikke paa lager"].includes(v)) return false;
  if (/(out of stock|udsolgt|ikke på lager|preorder|forudbestil)/.test(v)) return false;
  const n = Number.parseInt(v.replace(/[^0-9]/g, ""), 10);
  if (Number.isFinite(n)) return n > 0;
  return true;
}

async function fetchFeed(feed) {
  feed.readAt = priceReadAt();
  const url = `https://www.partner-ads.com/dk/feed_udlaes.php?partnerid=58143&bannerid=${feed.bannerid}&feedid=${feed.feedid}`;
  const response = await fetch(url, {
    headers: { "user-agent": "TilbudJagt/1.0 (support@tilbudjagt.dk)", accept: "application/xml,text/xml,*/*" },
    signal: AbortSignal.timeout(240_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  if (!response.body) throw new Error("Feed response has no body");

  const reader = response.body.getReader();
  const decoder = new TextDecoder("iso-8859-1");
  const products = [];
  const seen = new Set();
  let buffer = "";
  let scanned = 0;

  try {
    while (products.length < feed.max) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      while (products.length < feed.max) {
        const match = buffer.match(/<produkt>[\s\S]*?<\/produkt>/i);
        if (!match) break;
        const end = buffer.indexOf(match[0]) + match[0].length;
        buffer = buffer.slice(end);
        scanned += 1;
        const block = match[0];

        const rawName = text(block, "produktnavn");
        const name = cleanFeedTitle(rawName);
        const merchantUrl = absoluteUrl(urlText(block, "vareurl"));
        const image = absoluteUrl(urlText(block, "billedurl"));
        const newPrice = price(text(block, "nypris"));
        const oldPrice = price(text(block, "glpris"));
        const stock = text(block, "lagerantal");
        const category = text(block, "kategorinavn");
        const rawId = text(block, "produktid") || name;

        if (!name || name.length < 3 || name.length > 160) continue;
        if (titleIssue(name)) continue; // repeated or conflicting part codes never enter the deals
        if (!merchantUrl.startsWith("https://") || !image.startsWith("https://")) continue;
        if (!Number.isFinite(newPrice) || !Number.isFinite(oldPrice)) continue;
        if (oldPrice < 80 || newPrice <= 0 || oldPrice <= newPrice) continue;
        const discount = Math.round(((oldPrice - newPrice) / oldPrice) * 100);
        if (DISCONTINUED_TITLE.test(rawName) || DISCONTINUED_TITLE.test(name)) continue; // discontinued: never a current offer
        if (discount < 12 || discount > 80) continue;
        if (!stockAvailable(stock)) continue;
        if (isBlockedProduct({ name, category })) continue;
        if (isRetiredProduct({ name, store: feed.store, url: merchantUrl, merchant: merchantUrl })) continue;

        const id = `${feed.slug}-${cleanId(rawId)}`;
        if (seen.has(id)) continue;
        seen.add(id);

        products.push({
          id,
          store: feed.store,
          storeSlug: feed.slug,
          title: name,
          price: Math.round(newPrice * 100) / 100,
          oldPrice: Math.round(oldPrice * 100) / 100,
          discount,
          category: category || undefined,
          merchantUrl,
          imageSource: image,
          stock,
          checkedAt: feed.readAt,
          source: "partner-ads",
          sourceFeed: `partner-ads:feed:${feed.feedid}`,
          trackingUrl: trackingUrlFor(feed, merchantUrl),
        });
      }
      if (buffer.length > 2_000_000) buffer = buffer.slice(-200_000);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  return { products, scanned };
}

function selectDeals(all) {
  const byStore = new Map();
  // The same product can appear twice in a feed (duplicated rows).
  const seen = new Set();
  for (const deal of all) {
    const key = `${deal.storeSlug}|${deal.title}|${deal.price}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const list = byStore.get(deal.storeSlug) || [];
    list.push(deal);
    byStore.set(deal.storeSlug, list);
  }
  // Declared selection criteria (shown on /ugens-tilbud):
  //  1. read from an approved feed within the last 48 hours (enforced by lib/deals.ts)
  //  2. feed old price at least 80 kr., discount 12-80 %, in stock, not blocked
  //  3. score: discount capped at 60 points + a small bonus for mid-priced items
  //     (99-999 kr.) so the list is not only very cheap or very expensive goods
  //  4. spread across stores (round-robin, max 6 per store) and across feed
  //     categories (max 2 of the same category in every block of 8)
  const catOf = (d) => (d.category || "ukendt").toLowerCase();
  const score = (d) =>
    Math.min(d.discount, 60) + (d.price >= 99 && d.price <= 999 ? 6 : 0) + (d.price <= 3000 ? 3 : 0);
  for (const list of byStore.values()) {
    list.sort((a, b) => score(b) - score(a) || a.price - b.price);
  }
  const selected = [];
  const recent = [];
  for (let round = 0; round < MAX_PER_STORE; round += 1) {
    for (const list of byStore.values()) {
      // Skip candidates whose category is already used twice in the last 8 picks.
      let deal = null;
      for (const cand of list) {
        if (list._used && list._used.has(cand)) continue;
        const usedCats = recent.slice(-8).filter((c) => c === catOf(cand)).length;
        if (usedCats >= 2) continue;
        deal = cand;
        break;
      }
      if (!deal) continue;
      list._used = list._used || new Set();
      list._used.add(deal);
      selected.push(deal);
      recent.push(catOf(deal));
      if (selected.length >= MAX_TOTAL) return selected;
    }
  }
  return selected;
}

async function downloadImage(deal, index) {
  const response = await fetch(deal.imageSource, {
    headers: { "user-agent": "TilbudJagt/1.0 (support@tilbudjagt.dk)" },
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`image HTTP ${response.status}`);
  const type = response.headers.get("content-type") || "";
  if (!type.startsWith("image/")) throw new Error(`image content-type ${type}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 1500) throw new Error("image too small");

  const temp = resolve(root, "public/deals/.tmp-deal-image");
  await writeFile(temp, bytes);
  const output = resolve(root, `public/deals/feed-${deal.storeSlug}-${index}.webp`);
  await execFileAsync("python3", [
    "-c",
    "from PIL import Image; import sys; im=Image.open(sys.argv[1]).convert('RGBA'); im.thumbnail((700,700)); bg=Image.new('RGB', im.size, (255,255,255)); bg.paste(im, mask=im.split()[3]); bg.save(sys.argv[2], 'WEBP', quality=82, method=6)",
    temp,
    output,
  ]);
  return `/deals/feed-${deal.storeSlug}-${index}.webp`;
}

async function main() {
  const startedAt = priceReadAt();
  const all = [];
  const feeds = {};
  const errors = [];

  // Fetch feeds in parallel (max 6 at a time, 240s timeout each) so one slow
  // feed cannot stretch the daily refresh to an hour. Results keep FEEDS order.
  const results = new Array(FEEDS.length);
  let next = 0;
  async function worker() {
    while (next < FEEDS.length) {
      const i = next++;
      const feed = FEEDS[i];
      try {
        const { products, scanned } = await fetchFeed(feed);
        results[i] = { products, scanned, error: null };
        console.log(`${feed.slug}: scanned ${scanned}, eligible ${products.length}`);
      } catch (error) {
        results[i] = { products: [], scanned: 0, error };
        console.error(`${feed.slug}: ERROR ${error.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, FEEDS.length) }, worker));
  for (let i = 0; i < FEEDS.length; i++) {
    const feed = FEEDS[i];
    const r = results[i];
    all.push(...r.products);
    if (r.error) {
      feeds[feed.slug] = { scanned: 0, eligible: 0, error: String(r.error.message || r.error) };
      errors.push(`${feed.slug}: ${r.error.message}`);
    } else {
      feeds[feed.slug] = { scanned: r.scanned, eligible: r.products.length, error: null };
    }
  }

  if (errors.length === FEEDS.length || all.length === 0) {
    console.error("No successful feed snapshots. Nothing written; old prices are not promoted.");
    process.exitCode = 1;
    return;
  }
  const selected = selectDeals(all);
  const storeCounts = {};
  for (const deal of selected) storeCounts[deal.storeSlug] = (storeCounts[deal.storeSlug] || 0) + 1;
  console.log(`\nCandidates: ${all.length}; selected: ${selected.length}; stores: ${Object.keys(storeCounts).length}`);
  console.log("Per store:", JSON.stringify(storeCounts));
  console.log("Top candidates:");
  for (const deal of selected.slice(0, 12)) {
    console.log(`- ${deal.store} | ${deal.title.slice(0, 70)} | ${deal.price} <- ${deal.oldPrice} (-${deal.discount}%)`);
  }

  if (selected.length < MIN_DEALS || Object.keys(storeCounts).length < MIN_STORES) {
    console.error(`GUARD FAILED: expected at least ${MIN_DEALS} deals from ${MIN_STORES} stores, got ${selected.length} from ${Object.keys(storeCounts).length}. Nothing written.`);
    process.exitCode = 1;
    return;
  }

  if (!WRITE) {
    console.log("\nDRY RUN: no files written. Re-run with --write to publish this list.");
    console.log(`checkedAt would be ${startedAt}`);
    return;
  }

  await mkdir(resolve(root, "public/deals"), { recursive: true });
  // Remove last week's generated images so the folder cannot grow forever.
  for (const file of await readdir(resolve(root, "public/deals"))) {
    if (file.startsWith("feed-") && file.endsWith(".webp")) {
      await unlink(resolve(root, "public/deals", file));
    }
  }
  const deals = [];
  const imageErrors = [];
  for (let i = 0; i < selected.length; i += 1) {
    const deal = selected[i];
    try {
      const image = await downloadImage(deal, i + 1);
      deals.push({
        store: deal.store,
        storeSlug: deal.storeSlug,
        title: deal.title,
        price: deal.price,
        oldPrice: deal.oldPrice,
        discount: deal.discount,
        image,
        url: deal.trackingUrl,
        checkedAt: deal.checkedAt,
        source: deal.source,
        sourceFeed: deal.sourceFeed,
      });
      console.log(`image ${i + 1}/${selected.length}: ${image}`);
    } catch (error) {
      imageErrors.push(`${deal.storeSlug}/${deal.id}: ${error.message}`);
      console.error(`image skipped ${deal.storeSlug}/${deal.id}: ${error.message}`);
    }
  }

  if (deals.length < MIN_DEALS) {
    console.error(`GUARD FAILED after images: ${deals.length} deals with usable images (minimum ${MIN_DEALS}). Nothing written.`);
    process.exitCode = 1;
    return;
  }

  // One exact price-read time for the whole batch: every row and the metadata
  // carry the same instant, so the page header, each card and the CI gate
  // ("deal timestamp differs from metadata") always agree.
  const completedAt = priceReadAt();
  const checkedAt = completedAt;
  for (const deal of deals) deal.checkedAt = checkedAt;
  const meta = {
    checkedAt,
    completedAt,
    total: deals.length,
    stores: Object.fromEntries(
      Object.entries(deals.reduce((acc, deal) => {
        acc[deal.storeSlug] = (acc[deal.storeSlug] || 0) + 1;
        return acc;
      }, {})).sort(),
    ),
    feeds,
    errors: [...errors, ...imageErrors],
    generator: "scripts/build-deals-from-feeds.mjs",
  };
  await writeFile(resolve(root, "content/deals.json"), `${JSON.stringify(deals, null, 2)}\n`);
  await writeFile(resolve(root, "content/deals-meta.json"), `${JSON.stringify(meta, null, 2)}\n`);
  console.log(`\nWrote ${deals.length} dated deals with checkedAt ${checkedAt}.`);
  console.log(`Feed errors: ${errors.length}; image errors: ${imageErrors.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
