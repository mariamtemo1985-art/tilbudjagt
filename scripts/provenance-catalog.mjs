// Only preserve a catalogue price when the same store, name, price and URL
// occur in the current, genuinely timestamped search index.
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const products = JSON.parse(readFileSync(new URL('content/products.json', root), 'utf8'));
const index = JSON.parse(readFileSync(new URL('content/price-search.json', root), 'utf8'));
const freshAt = Date.now() - 48 * 60 * 60 * 1000;
const names = new Map(Object.entries(index.stores || {}).map(([slug, name]) => [name, slug]));
const rows = index.items.filter(row => Date.parse(row[4]) >= freshAt);
const byUrl = new Map(rows.map(row => [`${row[0]}|${row[3]}`, row]));
const byTriple = new Map(rows.map(row => [`${row[0]}|${row[1].toLowerCase()}|${row[2]}`, row]));
let matched = 0;
for (const product of products) {
  const slug = names.get(product.store) || product.store;
  const row = byUrl.get(`${slug}|${product.url}`) || byTriple.get(`${slug}|${product.name.toLowerCase()}|${product.price}`);
  product.checkedAt = row ? row[4] : null;
  if (row) matched += 1;
}
if (products.length < 500) throw new Error('Catalogue too small');
writeFileSync(new URL('content/products.json', root), JSON.stringify(products) + '\n');
console.log(`${matched}/${products.length} catalogue rows retain proven feed-read timestamps; rest hidden.`);
