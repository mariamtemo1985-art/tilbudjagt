#!/usr/bin/env node
/**
 * Clean merchant-feed titles at the source (content/*.json).
 *
 * Rule (scripts/product-policy.mjs):
 *   - a repeated part code ("Xerox 006R01827 ... 006R01827") is removed;
 *   - a title with two different part codes cannot be verified and is
 *     removed instead of guessed;
 *   - nothing else is rewritten. Prices, timestamps and URLs stay untouched.
 *
 * Dry run by default; pass --write to persist. The content guard fails the
 * build if an unclean title ever comes back through a new feed read.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanFeedTitle, titleIssue } from "./product-policy.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const WRITE = process.argv.includes("--write");
const read = (file) => JSON.parse(readFileSync(join(ROOT, "content", file), "utf8"));
const write = (file, value, pretty) =>
  writeFileSync(join(ROOT, "content", file), pretty ? `${JSON.stringify(value, null, 2)}\n` : `${JSON.stringify(value)}\n`);

let changed = 0;
let removed = 0;

function cleanRows(rows, field, label) {
  const kept = [];
  for (const row of rows) {
    const before = row[field];
    const after = cleanFeedTitle(before);
    const issue = titleIssue(after);
    if (issue) {
      removed += 1;
      console.log(`REMOVE ${label}: ${issue} :: ${before}`);
      continue;
    }
    if (after !== before) {
      changed += 1;
      console.log(`CLEAN  ${label}: ${before}\n              -> ${after}`);
      row[field] = after;
    }
    kept.push(row);
  }
  return kept;
}

/* products.json + products-meta.json */
const products = read("products.json");
const cleanProducts = cleanRows(products, "name", "products");
if (cleanProducts.length !== products.length) {
  const meta = read("products-meta.json");
  for (const slug of Object.keys(meta.stores || {})) {
    meta.stores[slug] = cleanProducts.filter((product) => String(product.id).startsWith(`${slug}-`)).length;
  }
  meta.total = cleanProducts.length;
  if (WRITE) write("products-meta.json", meta, true);
}

/* price-search.json */
const index = read("price-search.json");
const removedIndex = [];
index.items = index.items.filter((item) => {
  const before = item[1];
  const after = cleanFeedTitle(before);
  const issue = titleIssue(after);
  if (issue) {
    removed += 1;
    removedIndex.push(before);
    console.log(`REMOVE index: ${issue} :: ${before}`);
    return false;
  }
  if (after !== before) {
    changed += 1;
    item[1] = after;
    console.log(`CLEAN  index: ${before}\n              -> ${after}`);
  }
  return true;
});
if (typeof index.total === "number") index.total = index.items.length;
if (index.totalItems !== undefined) index.totalItems = index.items.length;

/* deals.json + deals-meta.json */
const deals = read("deals.json");
const cleanDeals = cleanRows(deals, "title", "deals");
if (cleanDeals.length !== deals.length) {
  const meta = read("deals-meta.json");
  for (const slug of Object.keys(meta.stores || {})) {
    meta.stores[slug] = cleanDeals.filter((deal) => deal.storeSlug === slug).length;
  }
  meta.total = cleanDeals.length;
  if (WRITE) write("deals-meta.json", meta, true);
}

if (WRITE) {
  if (cleanProducts.length !== products.length || changed) write("products.json", cleanProducts, false);
  write("price-search.json", index, false);
  if (cleanDeals.length !== deals.length || changed) write("deals.json", cleanDeals, true);
  console.log(`Wrote: ${changed} titles cleaned, ${removed} rows removed (${removedIndex.length} in search index).`);
} else {
  console.log(`Dry run: ${changed} titles to clean, ${removed} rows to remove (${removedIndex.length} in search index). Pass --write to persist.`);
}
