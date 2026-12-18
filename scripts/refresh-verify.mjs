#!/usr/bin/env node
/**
 * Fails the scheduled refresh when the committed price read did not advance.
 * This is the check that would have caught the 18 December 2026 failure where
 * the scheduled run finished "successfully" while deals-meta.json still said
 * 17 December 18:13.
 *
 * Checks content/deals-meta.json and content/products-meta.json:
 *   - checkedAt parses and is not in the future
 *   - it is no older than --max-age minutes (default 90)
 *   - deals total >= --min-deals (default 10) and >= 3 stores
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const maxAgeMinutes = Number(arg("--max-age", "90"));
const minDeals = Number(arg("--min-deals", "10"));
const problems = [];

const read = (file) => {
  try {
    return JSON.parse(readFileSync(path.join(root, file), "utf8"));
  } catch (error) {
    problems.push(`${file}: ${error.message}`);
    return null;
  }
};

const now = Date.now();
const checkTime = (file, meta) => {
  const stamp = meta?.checkedAt ?? meta?.updatedAt;
  if (!stamp) {
    problems.push(`${file}: no checkedAt/updatedAt`);
    return;
  }
  const t = new Date(stamp).getTime();
  if (Number.isNaN(t)) return problems.push(`${file}: timestamp is not a date`);
  const age = (now - t) / 60000;
  if (age < -5) problems.push(`${file}: timestamp is in the future (${stamp})`);
  else if (age > maxAgeMinutes) problems.push(`${file}: timestamp ${stamp} is ${Math.round(age)} min old (max ${maxAgeMinutes})`);
  else console.log(`${file}: ${stamp} (${Math.round(age)} min old)`);
};

const deals = read("content/deals-meta.json");
checkTime("content/deals-meta.json", deals);
if (deals) {
  if (!(deals.total >= minDeals)) problems.push(`deals total ${deals.total} < ${minDeals}`);
  const stores = Object.keys(deals.stores ?? {}).length;
  if (stores < 3) problems.push(`deals come from ${stores} stores (< 3)`);
}
const products = read("content/products-meta.json");
checkTime("content/products-meta.json", products);

if (problems.length) {
  console.error("REFRESH VERIFY FAILED:");
  for (const p of problems) console.error(" - " + p);
  process.exit(1);
}
console.log("REFRESH VERIFY OK: price read advanced and deals are fresh");
