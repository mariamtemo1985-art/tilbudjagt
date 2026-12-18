#!/usr/bin/env node
/**
 * Pre-publish gate: retired affiliate programs and products never come back.
 *
 * Fails when any of the following still contains Vivas, Livera, an Adtraction
 * program whose name ends in «enter DK», or Cloudmat Pro from Reliefr:
 *   - content/products.json, content/price-search.json, content/deals.json,
 *     content/price-comparisons.json, content/coupons.json, content/stores.json
 *   - any source file in app/, components/ or lib/ that hard-codes a tracking
 *     link to a retired domain
 *
 * Usage: node scripts/retired-affiliates-gate.mjs
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RETIRED, isRetiredName, isRetiredStore, isRetiredUrl, isRetiredProduct } from "./retired-affiliates.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const errors = [];

const products = JSON.parse(read("content/products.json"));
const search = JSON.parse(read("content/price-search.json"));
const deals = JSON.parse(read("content/deals.json"));
const comparisons = JSON.parse(read("content/price-comparisons.json"));
const coupons = JSON.parse(read("content/coupons.json"));
const stores = JSON.parse(read("content/stores.json"));

const list = (x) => (Array.isArray(x) ? x : x?.deals ?? x?.items ?? x?.products ?? x?.coupons ?? x?.comparisons ?? []);
const sample = (where, row) => {
  const name = row?.name ?? row?.title ?? row?.product ?? row?.code ?? "";
  if (errors.length < 40) errors.push(`${where}: ${name || JSON.stringify(row).slice(0, 80)}`);
};

for (const p of products) if (isRetiredProduct({ name: p?.name ?? p?.title, store: p?.store, url: p?.url, merchant: p?.merchantUrl })) sample("products.json", p);
for (const row of search.items ?? []) {
  const url = row[3];
  if (isRetiredProduct({ name: row[1], store: search.stores?.[row[0]] ?? row[0], url })) sample("price-search.json", { name: row[1] });
}
for (const d of list(deals)) if (isRetiredProduct({ name: d?.title ?? d?.name, store: d?.store, url: d?.url ?? d?.affiliateUrl ?? d?.link, merchant: d?.merchantUrl })) sample("deals.json", d);
for (const c of list(comparisons)) if (isRetiredProduct({ name: c?.name ?? c?.title, store: c?.store, url: c?.url })) sample("price-comparisons.json", c);
for (const c of list(coupons)) if (isRetiredProduct({ name: c?.title ?? c?.code, store: c?.store ?? c?.storeName, url: c?.url ?? c?.link })) sample("coupons.json", c);
for (const s of stores) if (isRetiredStore(s)) sample("stores.json", s);

// Hard-coded tracking links in code (not content) for retired program domains.
const retiredDomains = RETIRED.programs.flatMap((p) => p.domains ?? []);
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(tsx?|mjs|jsx?)$/.test(entry)) {
      const text = readFileSync(full, "utf8");
      for (const d of retiredDomains) {
        const re = new RegExp(`https?://[^"'\\s]*${d.replace(/\./g, "\\.")}`, "gi");
        for (const hit of text.match(re) ?? []) {
          if (hit.includes("/t/t?a=") || hit.includes("adtraction")) errors.push(`${path.relative(root, full)}: tracking link to retired domain ${hit.slice(0, 90)}`);
        }
      }
    }
  }
}
for (const dir of ["app", "components", "lib"]) walk(path.join(root, dir));

if (errors.length) {
  console.error("RETIRED-AFFILIATE GATE BLOCKED:\n - " + [...new Set(errors)].join("\n - "));
  process.exit(1);
}
console.log(
  `RETIRED-AFFILIATE GATE OK: 0 rows for ${RETIRED.programs.map((p) => p.name).join(", ")}; 0 rows for ${RETIRED.products.map((p) => p.name).join(", ")}`,
);
