#!/usr/bin/env node
/** Verify approved coupon redirects. Never claim a new manual code review. */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const coupons = JSON.parse(await readFile(resolve(root, 'content/coupons.json'), 'utf8'));
const metaPath = resolve(root, 'content/coupons-meta.json');
const meta = JSON.parse(await readFile(metaPath, 'utf8'));
const failures = [];
let checked = 0;
async function check(coupon) {
  try {
    const res = await fetch(coupon.url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(20000),
      headers: { 'User-Agent': 'TilbudJagt-LinkCheck/1.0' },
    });
    if (res.status < 200 || res.status >= 400) throw new Error(`HTTP ${res.status}`);
    checked += 1;
  } catch (error) {
    failures.push(`${coupon.store}: ${error.message}`);
  }
}
for (let i = 0; i < coupons.length; i += 3) {
  await Promise.all(coupons.slice(i, i + 3).map(check));
}
if (failures.length) {
  console.error('Coupon link check failed; no new check timestamp written.');
  for (const failure of failures) console.error(' - ' + failure);
  process.exit(1);
}
// A live redirect does not prove that a code works or still has a valid expiry.
await writeFile(metaPath, JSON.stringify({
  ...meta,
  linksCheckedAt: new Date().toISOString(),
  linksOk: true,
  linksCheckedCount: checked,
}, null, 2) + '\n');
console.log(`Checked ${checked} approved coupon redirects; original code-review date unchanged: ${meta.checkedAt}`);
