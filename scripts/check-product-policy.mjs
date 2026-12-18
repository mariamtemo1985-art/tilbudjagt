import { readFileSync } from 'node:fs';
import { isBlockedProduct } from './product-policy.mjs';
for (const file of ['products','deals']) {
 const rows=JSON.parse(readFileSync(new URL(`../content/${file}.json`,import.meta.url),'utf8'));
 const blocked=rows.filter(row=>isBlockedProduct({name:row.title||row.name,category:row.category || "Andet"}));
 if(blocked.length) {console.error(file, blocked.length, blocked.slice(0,10).map(r=>[r.category,r.title||r.name]));process.exit(1);}
}
const index=JSON.parse(readFileSync(new URL('../content/price-search.json',import.meta.url),'utf8'));
const blocked=index.items.filter(r=>isBlockedProduct({name:r[1],category:r[6]}));
if(blocked.length){console.error('search',blocked.length,blocked.slice(0,10).map(r=>[r[6],r[1]]));process.exit(1);}
console.log('Shared product policy PASS');
