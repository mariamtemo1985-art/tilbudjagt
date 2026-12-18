#!/usr/bin/env node
/** Remove forbidden catalogue/index rows without altering merchant timestamps. */
import { readFile, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { cleanFeedTitle, isBlockedProduct, normalizeCategory, titleIssue } from "./product-policy.mjs";
import { isRetiredProduct } from "./retired-affiliates.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
async function json(file) { return JSON.parse(await readFile(resolve(root, file), "utf8")); }
const products = await json("content/products.json");
const meta = await json("content/products-meta.json");
const index = await json("content/price-search.json");
const cleanProducts = products
  .filter((product) => !isBlockedProduct(product) && !isRetiredProduct(product))
  .map((product) => ({ ...product, name: cleanFeedTitle(product.name) }))
  .filter((product) => !titleIssue(product.name));
const lookup = new Map();
for (const product of products) {
  lookup.set(`${product.store}|${product.name}|${product.price}`, normalizeCategory(product.category));
}
const cleanItems = index.items.map((item) => [item[0], cleanFeedTitle(item[1]), ...item.slice(2)]).filter((item) => !titleIssue(item[1])).filter((item) => {
  const category = item[6] || lookup.get(`${index.stores[item[0]] || item[0]}|${item[1]}|${item[2]}`) || "Katalog";
  return !isBlockedProduct({ name: item[1], category }) && !isRetiredProduct({ name: item[1], store: index.stores?.[item[0]] ?? item[0], url: item[3] });
}).map((item) => {
  const category = normalizeCategory(item[6]) || lookup.get(`${index.stores[item[0]] || item[0]}|${item[1]}|${item[2]}`) || "Katalog";
  return item.length > 6 ? [...item.slice(0, 6), category] : [...item, category];
});
if (cleanProducts.length < 500 || cleanItems.length < 300) throw new Error("Catalogue guard: filtered result unexpectedly small; nothing written.");
for (const key of Object.keys(meta.stores || {})) {
  meta.stores[key] = cleanProducts.filter((product) => String(product.id).startsWith(`${key}-`)).length;
}
meta.total = cleanProducts.length;
meta.filteredAt = new Date().toISOString();
meta.policy = "Exclude empty/None, adult and alcohol categories and products.";
// All row timestamps and the merchant read time stay untouched.
index.items = cleanItems;
index.total = cleanItems.length;
index.note = "Priser fra butikkernes feeds. Fragt indgår ikke. Ingen købssidestest.";
await writeFile(resolve(root, "content/products.json"), `${JSON.stringify(cleanProducts)}\n`);
await writeFile(resolve(root, "content/products-meta.json"), `${JSON.stringify(meta, null, 2)}\n`);
await writeFile(resolve(root, "content/price-search.json"), `${JSON.stringify(index)}\n`);
console.log(`Removed ${products.length - cleanProducts.length} catalogue rows and ${index.items.length - cleanItems.length} search rows. Merchant timestamps unchanged.`);
