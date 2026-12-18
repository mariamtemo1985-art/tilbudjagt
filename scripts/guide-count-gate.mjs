#!/usr/bin/env node
/**
 * Post-build guide count gate: the visible count, the guide index, the
 * sitemap and the guide data file must all agree, so no page can show a
 * stale "N redaktionelle guides" number. Also checks that every guide page
 * was prerendered and that the index and sitemap link to the same set.
 *
 * Usage: node scripts/guide-count-gate.mjs [.next/server/app]
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";

const dir = path.resolve(process.argv[2] || ".next/server/app");
const read = (p) => readFileSync(path.join(dir, p), "utf8");
const root = path.resolve(".");
const data = JSON.parse(readFileSync(path.join(root, "content/guides-2026-q4.json"), "utf8"));
const oldTs = readFileSync(path.join(root, "lib/guides.ts"), "utf8");
const oldSlugs = [...oldTs.matchAll(/slug: "([a-z0-9-]+)"/g)].map((m) => m[1]);
const all = new Set([...oldSlugs, ...data.map((g) => g.slug)]);

const index = read("guides.html");
const indexed = new Set([...index.matchAll(/href="\/guides\/([a-z0-9-]+)"/g)].map((m) => m[1]));
const label = /(\d+)\s+redaktionelle guides/.exec(index);
const sitemap = read("sitemap.xml.body");
const inSitemap = new Set([...sitemap.matchAll(/<loc>https:\/\/www\.tilbudjagt\.dk\/guides\/([a-z0-9-]+)<\/loc>/g)].map((m) => m[1]));
const prerendered = new Set(readdirSync(path.join(dir, "guides")).filter((f) => f.endsWith(".html")).map((f) => f.replace(/\.html$/, "")));

const problems = [];
if (!label) problems.push("guides index shows no count label");
else if (Number(label[1]) !== all.size) problems.push(`index label says ${label[1]}, data has ${all.size}`);
if (indexed.size !== all.size) problems.push(`index lists ${indexed.size} guides, data has ${all.size}`);
if (inSitemap.size !== all.size) problems.push(`sitemap lists ${inSitemap.size} guides, data has ${all.size}`);
for (const s of all) {
  if (!indexed.has(s)) problems.push(`guide missing from index: ${s}`);
  if (!inSitemap.has(s)) problems.push(`guide missing from sitemap: ${s}`);
  if (!prerendered.has(s) && !existsSync(path.join(dir, "guides", `${s}.html`))) problems.push(`guide not prerendered: ${s}`);
}
if (problems.length) {
  console.error("GUIDE COUNT GATE FAILED:\n - " + problems.join("\n - "));
  process.exit(1);
}
console.log(`GUIDE COUNT GATE OK: ${all.size} guides in index, sitemap, count label and prerendered pages`);
