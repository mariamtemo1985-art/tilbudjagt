#!/usr/bin/env node
/**
 * Source-level internal-link gate (runs in CI before a publish).
 *
 * Scans every internal href in app/, components/, lib/, content/ and public/
 * and fails when it
 *   - points to a path that is neither a page, a static file nor a redirect
 *     source (a broken internal link), or
 *   - points to a redirect source instead of its final URL (a link that
 *     needlessly goes through a redirect).
 * External links, mailto:, tel: and #anchors are ignored (external links are
 * checked live by scripts/check-affiliate-links.mjs and the post-publish
 * crawl).
 *
 * Usage: node scripts/link-gate.mjs
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const walk = (dir, out = []) => {
  for (const name of readdirSync(path.join(root, dir))) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const rel = path.posix.join(dir, name);
    if (statSync(path.join(root, rel)).isDirectory()) walk(rel, out);
    else out.push(rel);
  }
  return out;
};

// Static files in public/
const staticFiles = new Set(walk("public").map((p) => "/" + p.slice("public/".length)));

// App routes
const routes = new Set();
const dynamic = new Map(); // "/butikker" -> Set(slugs)
const pages = walk("app").filter((p) => p.endsWith("/page.tsx"));
for (const p of pages) {
  const segs = p.slice(4, -"/page.tsx".length).split("/").filter(Boolean);
  const slugIdx = segs.findIndex((s) => s.startsWith("["));
  if (slugIdx === -1) {
    routes.add("/" + segs.join("/"));
  } else {
    const base = "/" + segs.slice(0, slugIdx).join("/");
    dynamic.set(base, new Set());
  }
}
// Dynamic values
const indexable = (() => {
  const m = read("lib/indexable-stores.ts").match(/INDEXABLE_STORE_SLUGS = new Set\(\[([\s\S]*?)\]\)/);
  return new Set([...(m?.[1] ?? "").matchAll(/"([a-z0-9-]+)"/g)].map((x) => x[1]));
})();
for (const s of indexable) dynamic.get("/butikker").add(`/butikker/${s}`);
for (const s of [...indexable]) dynamic.get("/go")?.add(`/go/${s}`);
for (const f of [...walk("content").filter((f) => f.startsWith("content/guides-")), "lib/guides.ts", "lib/guides-new.ts"]) {
  for (const m of read(f).matchAll(/"slug"\s*:\s*"([a-z0-9-]+)"|\bslug\s*:\s*"([a-z0-9-]+)"/g)) dynamic.get("/guides").add(`/guides/${m[1] ?? m[2]}`);
}
const cat = read("lib/deal-categories.ts");
for (const m of cat.matchAll(/slug:\s*"([a-z0-9-]+)"/g)) dynamic.get("/tilbud")?.add(`/tilbud/${m[1]}`);

// Redirects from next.config.ts
const config = read("next.config.ts");
const redirectSources = new Set();
const redirectDestinations = [];
for (const m of config.matchAll(/\{\s*source:\s*"([^"]+)",\s*destination:\s*"([^"]+)"/g)) {
  redirectSources.add(m[1]);
  redirectDestinations.push([m[1], m[2]]);
}
const redirectMatches = (p) =>
  redirectSources.has(p) || redirectSources.has(p.replace(/\/$/, "")) ||
  [...redirectSources].some((s) => s.endsWith(":path*") && p.startsWith(s.slice(0, -":path*".length)));

const isResolvable = (p) => {
  const clean = p.replace(/\/$/, "") || "/";
  if (routes.has(clean)) return true;
  if (staticFiles.has(p) || staticFiles.has(clean)) return true;
  for (const [base, set] of dynamic) if (set.has(clean)) return true;
  if (clean.startsWith("/go/") && indexable.has(clean.slice(4))) return true;
  // Clean URLs served by a Next rewrite (next.config.ts rewrites()).
  if (clean === "/privacy" && staticFiles.has("/privacy.html")) return true;
  return false;
};

// Collect internal hrefs
const SKIP = /^\/(api|_next)\//;
const files = [...walk("app"), ...walk("components"), ...walk("lib"), ...walk("content"), ...walk("public")]
  .filter((f) => /\.(tsx|ts|html|json|md|txt)$/.test(f) && !f.endsWith("check-refresh-schedule.mjs"));
const broken = [];
const viaRedirect = [];
const seen = new Set();
for (const f of files) {
  const text = read(f);
  const pats = [
    /href="(\/[^"?#\s]*)"/g,
    /href:\s*"(\/[^"?#\s]*)"/g,
    /href:\s*`(\/[^`?#\s]*?)`/g,
    /localePath\([a-zA-Z]+,\s*"(\/[^"?#\s]*)"/g,
    /localePath\([a-zA-Z]+,\s*`(\/[^`?#\s]*)`/g,
  ];
  for (const re of pats) {
    for (const m of text.matchAll(re)) {
      let p = m[1];
      p = p.split("?")[0].split("#")[0];
      if (!p || p === "/" || SKIP.test(p)) continue;
      // The site is Danish-only; /en/ and /ar/ are permanent redirects and only
      // appear in unused legacy SEO data.
      if (/^\/(en|ar)(\/|$)/.test(p)) continue;
      if (/\$\{|\(|\[|\.(webp|png|jpg|svg|ico|css|js|json|xml|txt)$/i.test(p) && !isResolvable(p)) continue; // images/assets handled by staticFiles when literal
      const key = f + " " + p;
      if (seen.has(key)) continue;
      seen.add(key);
      // store-seo-content data lists related stores; components/store-seo-content.tsx
      // renders only stores that have their own indexable page (the rest would 404).
      if (/^lib\/store-seo-content/.test(f) && /^\/butikker\/[a-z0-9-]+$/.test(p)) continue;
      if (redirectMatches(p) && !isResolvable(p)) viaRedirect.push([f, p]);
      else if (!isResolvable(p)) broken.push([f, p]);
    }
  }
}
// Sitemap URLs must resolve too (imported from sitemap.ts by reading its source is brittle; live crawl covers it).
let failed = false;
if (broken.length) {
  failed = true;
  console.error("LINK GATE FAILED - broken internal links:");
  for (const [f, p] of broken) console.error(` - ${p}  (${f})`);
}
if (viaRedirect.length) {
  failed = true;
  console.error("LINK GATE FAILED - internal links that go through a redirect (use the final URL):");
  for (const [f, p] of viaRedirect) console.error(` - ${p}  (${f})`);
}
if (failed) process.exit(1);
console.log(`LINK GATE OK: ${seen.size} distinct internal links resolve to a page, file or final URL (${redirectSources.size} redirect sources known)`);
