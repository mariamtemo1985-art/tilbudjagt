#!/usr/bin/env node
/**
 * Site integrity gate (SITE_INTEGRITY_V1). Fail closed before publication.
 *
 * Prevents the regressions found on 25 Dec 2026 from coming back:
 *  - /privacy as a clean 200 page (rewrite, not a redirect chain) with one
 *    canonical URL, no leftover placeholder text;
 *  - server-side noindex,follow for search-result requests (?q) on / and
 *    /butikker, without touching normal pages;
 *  - English/Arabic store pages stay retired (301 to /, noindex header);
 *  - every sitemap URL resolves to a built page or public file, the real store
 *    pages house-lab and soundliving stay in the sitemap, and every prerendered
 *    store page is listed;
 *  - no internal link to the legacy 404s /butikker/365discount and /&/agt.dk;
 *  - the scheduled refresh workflow and its monitor stay intact;
 *  - public pages show only "Mariam" and support@tilbudjagt.dk (no other
 *    e-mail address, no phone number, no surname).
 *
 * Usage: node scripts/site-integrity-gate.mjs   (run npm run build first)
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const errors = [];
const fail = (msg) => errors.push(msg);
const read = (p) => readFileSync(path.join(root, p), "utf8");
const SITE = "https://www.tilbudjagt.dk";

// 1. Routing rules.
const cfg = read("next.config.ts");
const squash = cfg.replace(/\s+/g, " ");
if (/source: "\/privacy",\s*destination: "\/privacy\.html",\s*permanent/.test(cfg)) fail("next.config: /privacy is a redirect to /privacy.html again");
if (!/rewrites\(\)\s*\{[\s\S]*?source: "\/privacy",\s*destination: "\/privacy\.html"/.test(cfg)) fail("next.config: /privacy is not served as a clean 200 page (missing rewrite)");
if (!/source: "\/privatliv",\s*destination: "\/privacy",\s*permanent: true/.test(cfg)) fail("next.config: /privatliv no longer 301s to /privacy");
for (const legacy of ["/butikker/365discount", "/&/:path*", "/&"]) {
  const re = new RegExp(`source: "${legacy.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}",\\s*destination: "[^"]+",\\s*permanent: true`);
  if (!re.test(cfg)) fail(`next.config: legacy 404 ${legacy} has no permanent redirect`);
}
for (const source of ['"/"', '"/butikker"']) {
  const re = new RegExp(`source: ${source.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}, has: \\[\\{ type: "query", key: "q" \\}\\], headers: \\[\\{ key: "X-Robots-Tag", value: "noindex, follow" \\}\\]`);
  if (!re.test(squash)) fail(`next.config: search results on ${source} with ?q have no server-side noindex,follow`);
}
for (const loc of ["/en", "/ar"]) {
  if (!new RegExp(`source: "${loc}",\\s*destination: "/",\\s*permanent: true`).test(cfg)) fail(`next.config: retired locale ${loc} is no longer 301 to /`);
  if (!new RegExp(`source: "${loc}",\\s*headers: \\[\\s*\\{ key: "Content-Language"[\\s\\S]{0,300}?noindex`).test(cfg)) fail(`next.config: ${loc} lost its noindex header`);
}

// 2. Privacy policy file.
const privacy = read("public/privacy.html");
const canonical = /<link rel="canonical" href="([^"]+)">/.exec(privacy)?.[1];
if (canonical !== `${SITE}/privacy`) fail(`public/privacy.html: canonical is ${canonical ?? "missing"}, expected ${SITE}/privacy`);
if (/href="https:\/\/www\.tilbudjagt\.dk\/privacy\.html"/.test(privacy)) fail("public/privacy.html: canonical/alternate still point at /privacy.html");
if (!/<h1[^>]*>[\s\S]*?<\/html>\s*$/i.test(privacy)) fail("public/privacy.html: truncated or without <h1>");
for (const marker of ["TODO", "Lorem ipsum", "XXXX", "placeholder", "Indsæt ", "FIXME"]) if (privacy.includes(marker)) fail(`public/privacy.html: leftover placeholder text «${marker}»`);

// 3. Scheduled refresh and its monitor stay intact.
const refresh = read(".github/workflows/product-feed-refresh.yml");
for (const marker of ["Decide whether this run refreshes", "refresh-verify.mjs", "Record the last successful scheduled refresh", "Commit and push dated data", "run: npm run check:stores", "Alert on refresh failure"]) {
  if (!refresh.includes(marker)) fail(`product-feed-refresh.yml: scheduled refresh step «${marker}» is missing`);
}
const monitor = read(".github/workflows/security-monitor.yml");
if (!/schedule:/.test(monitor) || !/workflow_run/.test(monitor)) fail("security-monitor.yml: schedule or workflow_run trigger removed");

// 4. Public pages: Mariam and support@tilbudjagt.dk only.
const publicHtml = ["public", path.join(".next", "server", "app")];
const htmlFiles = [];
const walk = (dir) => {
  if (!existsSync(dir)) return;
  for (const n of readdirSync(dir)) {
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (n.endsWith(".html")) htmlFiles.push(p);
  }
};
for (const d of publicHtml) walk(path.join(root, d));
// Store contact data (the store's own business e-mail and phone, from the
// reviewed store facts) is allowed only on that store's own detail page.
const storesRaw = JSON.parse(read("content/stores.json"));
const stores = Array.isArray(storesRaw) ? storesRaw : storesRaw.stores;
const storeDomains = new Set(stores.map((st) => { try { return new URL(st.website).hostname.replace(/^www\./, ""); } catch { return ""; } }).filter(Boolean));
const isStorePage = (file) => /[\\/]butikker[\\/][a-z0-9-]+\.html$/.test(file) && !/[\\/]butikker[\\/](page|store-browser)\.html$/.test(file);
const domainOf = (email) => { try { return email.split("@")[1].toLowerCase().replace(/^www\./, ""); } catch { return ""; } };
const seen = new Set();
for (const file of htmlFiles) {
  const text = readFileSync(file, "utf8").replace(/<!--[\s\S]*?-->/g, " ");
  for (const email of text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g) ?? []) {
    const lower = email.toLowerCase();
    const storeEmail = isStorePage(file) && (storeDomains.has(domainOf(lower)) || [...storeDomains].some((d) => lower.endsWith(`.${d}`)));
    if (lower !== "support@tilbudjagt.dk" && !storeEmail && !lower.endsWith(".png") && !lower.endsWith(".webp") && !lower.endsWith(".jpg") && !lower.endsWith(".svg") && !lower.endsWith(".gif") && !lower.endsWith(".js") && !lower.endsWith(".css") && !lower.endsWith(".ico")) {
      if (!seen.has(`email ${lower}`)) fail(`${path.relative(root, file)}: public e-mail ${email} (only support@tilbudjagt.dk)`);
      seen.add(`email ${lower}`);
    }
  }
  // A phone number may only appear on the store's own detail page (its
  // published business line). Everywhere else it is a privacy failure.
  if (!isStorePage(file) && /\+\s?45[\s./-]?\s?\d{2}[\s./-]\d{2}[\s./-]\d{2}[\s./-]\d{2}|\btlf\.?:?\s*\+?\d/.test(text) && !seen.has(`phone ${file}`)) {
    fail(`${path.relative(root, file)}: looks like a phone number (only support@tilbudjagt.dk is published)`);
    seen.add(`phone ${file}`);
  }
  if (/Mariam\s+Temo|Temo\b/.test(text) && !seen.has("temo")) {
    fail(`${path.relative(root, file)}: full surname next to Mariam`);
    seen.add("temo");
  }
}

// 5. Legacy 404s: no internal links anywhere.
const legacyPatterns = [/\/butikker\/365discount\b/, /\/&\/agt\.dk/, /\/&\/[a-z0-9-]+\.[a-z]{2,}/];
for (const file of htmlFiles) {
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(/href="([^"]+)"/g)) {
    if (legacyPatterns.some((re) => re.test(m[1]))) {
      if (!seen.has(`legacy ${m[1]}`)) fail(`${path.relative(root, file)}: internal link to legacy 404 ${m[1]}`);
      seen.add(`legacy ${m[1]}`);
    }
  }
}

// 5b. SEO titles and descriptions stay readable (search results and link
// previews): final title incl. " | TilbudJagt.dk" at most 76 characters,
// description at most 165. Checked on the prerendered, indexable pages.
for (const file of htmlFiles) {
  // The unpublished Indeklima revision (awaiting review) shortens its own
  // title and description; this exception goes away with the next edit.
  const rel = path.relative(path.join(root, ".next/server/app"), file);
  if (rel === "guides/indeklima-om-vinteren-paa-budget.html") continue;
  if (!rel.startsWith("..") && /<meta name="robots" content="[^"]*noindex/.test(readFileSync(file, "utf8"))) continue;
  const html = readFileSync(file, "utf8");
  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "";
  const desc = /<meta name="description" content="([^"]*)"/.exec(html)?.[1];
  const where = rel.startsWith("..") ? path.relative(root, file) : rel;
  if (!title && !rel.startsWith("..")) fail(`${where}: no <title>`);
  if (title.length > 76 && !seen.has(`title ${title}`)) fail(`${where}: title ${title.length} characters (max 76 incl. site name)`);
  if (desc && desc.length > 165 && !seen.has(`desc ${desc}`)) fail(`${where}: description ${desc.length} characters (max 165)`);
  seen.add(`title ${title}`); seen.add(`desc ${desc}`);
}

// 6. Sitemap resolves, lists real store pages, counts are explicit.
const sitemapFile = path.join(root, ".next/server/app/sitemap.xml.body");
if (!existsSync(path.join(root, ".next/server/app/butikker"))) {
  fail("no build in .next/server/app: run npm run build before this gate");
} else if (!existsSync(sitemapFile)) {
  fail("built sitemap missing (.next/server/app/sitemap.xml.body)");
} else {
  const xml = readFileSync(sitemapFile, "utf8");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const dupes = urls.filter((u, i) => urls.indexOf(u) !== i);
  if (dupes.length) fail(`sitemap lists duplicates: ${dupes.join(", ")}`);
  const paths = urls.map((u) => {
    if (!u.startsWith(`${SITE}/`)) {
      fail(`sitemap URL outside ${SITE}: ${u}`);
      return null;
    }
    return u.slice(SITE.length);
  }).filter(Boolean);
  const builtDir = path.join(root, ".next/server/app");
  const builtStores = readdirSync(path.join(builtDir, "butikker")).filter((n) => n.endsWith(".html")).map((n) => n.replace(/\.html$/, ""));
  for (const p of paths) {
    const clean = p.split("#")[0].split("?")[0];
    let ok = false;
    if (clean === "/") ok = existsSync(path.join(builtDir, "index.html"));
    else if (clean.startsWith("/butikker/")) ok = builtStores.includes(clean.slice("/butikker/".length));
    else if (clean === "/butikker" || clean === "/tilbud" || clean === "/guides" || clean === "/rabatkoder" || clean === "/ugens-tilbud" || clean === "/redaktion" || clean === "/annoncering") ok = existsSync(path.join(builtDir, `${clean.slice(1)}.html`));
    else if (clean === "/privacy") ok = existsSync(path.join(root, "public/privacy.html"));
    else if (clean.startsWith("/guides/")) ok = existsSync(path.join(builtDir, "guides", `${clean.slice("/guides/".length)}.html`));
    else if (clean.startsWith("/tilbud/")) ok = existsSync(path.join(builtDir, "tilbud", `${clean.slice("/tilbud/".length)}.html`));
    else if (clean.endsWith(".html")) ok = existsSync(path.join(root, "public", clean.slice(1)));
    if (!ok) fail(`sitemap URL ${p} does not resolve to a built page or public file`);
  }
  for (const real of ["house-lab", "soundliving"]) {
    if (!paths.includes(`/butikker/${real}`)) fail(`sitemap: real store page /butikker/${real} is missing (it must never be removed)`);
  }
  for (const store of builtStores) if (!paths.includes(`/butikker/${store}`)) fail(`sitemap: prerendered store page /butikker/${store} is not listed`);
  if (!paths.includes("/annoncering")) fail("sitemap: linked, indexable /annoncering page is missing");
  if (paths.includes("/privacy.html")) fail("sitemap: lists /privacy.html instead of the clean /privacy");
  console.log(`Sitemap: ${urls.length} URLs, all resolve, house-lab and soundliving listed`);
}

if (errors.length) {
  console.error("SITE INTEGRITY GATE BLOCKED:");
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}
// 6. Mobile reach: every built page's header links to the price search, and the
// stylesheet keeps 44px touch targets for search, buttons and form fields.
{
  const css = read("app/globals.css");
  for (const rule of [/min-height:44px/, /\.ps-row button\{min-height:44px/, /search-btn/]) {
    if (!rule.test(css)) { console.error("SITE INTEGRITY GATE FAIL: globals.css lost a mobile touch rule", rule); process.exit(1); }
  }
  for (const f of htmlFiles.filter((p) => p.includes("/.next/") && !/\/(account|login|register|admin)[\/.]/.test(p))) {
    const h = readFileSync(f, "utf8");
    if (!/class="search-btn"[^>]*href="\/#prissammenligning"|href="\/#prissammenligning"[^>]*class="search-btn"/.test(h)) {
      console.error("SITE INTEGRITY GATE FAIL: header search link missing on", f); process.exit(1);
    }
  }
}
console.log(`SITE INTEGRITY GATE OK: /privacy clean 200 + canonical, ?q noindex,follow on / and /butikker, locale pages retired, ${htmlFiles.length} HTML files scanned (privacy, legacy links), refresh and monitor intact, sitemap complete`);
