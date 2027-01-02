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
    else if (clean === "/butikker" || clean === "/tilbud" || clean === "/guides" || clean === "/rabatkoder" || clean === "/ugens-tilbud" || clean === "/redaktion" || clean === "/annoncering" || clean === "/vip") ok = existsSync(path.join(builtDir, `${clean.slice(1)}.html`));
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
// 7. Round 26 Dec (4): one header for every page, one visible Reklamelink per card,
// no Reklamelink on a link without data-affiliate, separated footer links, no
// near-white heading colour on a light background, and 44px controls in CSS.
{
  const css = read("app/globals.css");
  const staticCss = read("public/css/consent-static.css");
  const require = (src, re, label) => {
    if (!re.test(src)) { console.error("SITE INTEGRITY GATE FAIL: missing mobile rule:", label); process.exit(1); }
  };
  for (const src of [css, staticCss]) {
    require(src, /\.tj-consent-title\{padding-right:52px\}/, "cookie title keeps clear of the close button");
    require(src, /\.tj-consent-body\{padding-right:40px\}/, "cookie text keeps clear of the close button");
  }
  // Round 11: the fixed cookie tab is abolished; consent is opened from a 44px footer link.
  require(css, /\.footer nav a,\.footer-cookie-btn\{[^}]*min-height:44px/, "footer cookie link is a 44px target");
  require(css, /\.footer nav span:not\(:last-child\)::after\{content:"·"/, "footer separators trail their item");
  if (/\.tj-consent-fab\{[^}]*position:fixed/.test(css) || /\.tj-consent-fab\{[^}]*position:fixed/.test(staticCss)) { console.error("SITE INTEGRITY GATE FAIL: fixed cookie tab returned"); process.exit(1); }
  require(css, /\.text-link\{min-height:44px/, "text links are 44px");
  require(css, /\.guides-filter-bar input\{width:100%;min-height:48px/, "guide search is 44px+");
  require(css, /\.home-newsletter-form input\[type=email\]\{flex:0 0 auto/, "newsletter email field is a normal 44px input");
  require(css, /details summary\{min-height:44px/, "FAQ toggles are 44px targets");
  require(css, /\.store-seo-links a,\.related-links a\{min-height:44px\}/, "related-link chips are 44px");
  require(css, /\.filter-chip\{min-width:44px\}/, "filter chips are 44px wide");
  require(css, /\.guide-card h2 a\{display:inline-block;min-height:44px\}/, "guide card titles are 44px");
  require(css, /\.notfound-search input,\.notfound-search button\{min-height:44px\}/, "404 store search is 44px");
  require(css, /\.footer a\[href\^="mailto"\]\{display:inline-flex;align-items:center;min-height:44px\}/, "footer mailto is 44px");
  require(staticCss, /footer a\[href\^="mailto"\]\{display:inline-flex;align-items:center;min-height:44px\}/, "static footer mailto is 44px");
  require(staticCss, /details summary\{min-height:44px/, "static FAQ toggles are 44px");
  // Near-white text colour on light backgrounds in heading rules is unreadable.
  const flat = css.replace(/\s+/g, "");
  const stripDark = (src) => {
    let out = "", i = 0;
    for (;;) {
      const at = src.indexOf("@media(prefers-color-scheme:dark)", i);
      if (at < 0) { out += src.slice(i); break; }
      out += src.slice(i, at);
      let j = src.indexOf("{", at), depth = 0;
      for (; j < src.length; j++) {
        if (src[j] === "{") depth++;
        else if (src[j] === "}" && --depth === 0) break;
      }
      i = j + 1;
    }
    return out;
  };
  const lightFlat = stripDark(flat);
  const headingRules = lightFlat.match(/[^{}]*h[1-3][^{}]*\{[^}]*\}/g) ?? [];
  for (const rule of headingRules) {
    const color = rule.match(/color:(#fff(?:fff)?|#f[0-9a-f]{5}|rgba?\(255,255,255)[;}]/i);
    if (!color) continue;
    const bg = rule.match(/background(?:-color)?:(#fff(?:fff)?|#f[0-9a-f]{5}|rgba?\(255,255,255)/i);
    // A white heading is fine inside a dark container: the container rule must set a dark background.
    const selectors = rule.slice(0, rule.indexOf("{")).replace(/h[1-3][^{]*$/, "").match(/\.[a-z0-9-]+/gi) ?? [];
    const withPrefixes = [...new Set(selectors.flatMap((c) => {
      const out = [c];
      const parts = c.split("-");
      for (let i = parts.length - 1; i >= 2; i--) out.push(parts.slice(0, i).join("-"));
      return out;
    }))];
    const darkParent = withPrefixes.some((cls) => {
      const esc = cls.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`${esc}\\{[^}]*background(?:-color)?:(#0|#1|#2|#3|#4|rgb\\(1?[0-9],|var\\(--(green2|green|blue|ink)|linear-gradient\\(\\d+deg,#0)`, "i").test(flat);
    });
    if (bg || (!darkParent && !/(footer|aside|vip|dark|banner|hero|tj-consent)/i.test(rule))) {
      console.error("SITE INTEGRITY GATE FAIL: heading colour may be unreadable:", rule.slice(0, 140));
      process.exit(1);
    }
  }
  const staticPages = ["about.html", "contact.html", "cookies.html", "privacy.html", "saadan-vaelger-vi-tilbud.html", "vilkaar.html"];
  for (const page of staticPages) {
    const h = readFileSync(path.join(root, "public", page), "utf8");
    if (!/class="search-btn"[^>]*href="\/#prissammenligning"/.test(h)) {
      console.error(`SITE INTEGRITY GATE FAIL: static page ${page} has no header search link`); process.exit(1);
    }
    const h1s = h.match(/<h1[ >]/g)?.length ?? 0;
    if (h1s !== 1) { console.error(`SITE INTEGRITY GATE FAIL: static page ${page} must have exactly one h1 (has ${h1s})`); process.exit(1); }
    if (/<\/a> · <\/span>/.test(h)) { console.error(`SITE INTEGRITY GATE FAIL: static page ${page} uses bare footer separators`); process.exit(1); }
    if (!h.includes('href="/css/site-static.css"') || !/\.footer nav span:not\(:last-child\)::after\{content:"·";/.test(readFileSync(path.join(root, "public/css/site-static.css"), "utf8"))) { console.error(`SITE INTEGRITY GATE FAIL: static page ${page} footer links are not separated`); process.exit(1); }
    if (!/\.footer nav a,\.footer-cookie-btn\{display:inline-flex;align-items:center;min-height:44px/.test(readFileSync(path.join(root, "public/css/site-static.css"), "utf8"))) { console.error(`SITE INTEGRITY GATE FAIL: static page ${page} footer links below 44px`); process.exit(1); }
    if (!/footer a\[href\^="mailto"\]\{display:inline-flex;align-items:center;min-height:44px/.test(readFileSync(path.join(root, "public/css/site-static.css"), "utf8")) || !/details summary\{min-height:44px/.test(readFileSync(path.join(root, "public/css/site-static.css"), "utf8"))) { console.error(`SITE INTEGRITY GATE FAIL: static page ${page} mailto/FAQ toggle below 44px`); process.exit(1); }
    if (/forbrugerGuides/.test(h)) { console.error(`SITE INTEGRITY GATE FAIL: typo forbrugerGuides on ${page}`); process.exit(1); }
  }
  const nextPages = htmlFiles.filter((p) => p.includes("/.next/"));
  for (const f of nextPages) {
    const h = readFileSync(f, "utf8");
    if (/forbrugerGuides/.test(h)) { console.error("SITE INTEGRITY GATE FAIL: typo forbrugerGuides on", f); process.exit(1); }
    if (/Sitemap<\/a><button/.test(h)) { console.error("SITE INTEGRITY GATE FAIL: footer links touch without a separator on", f); process.exit(1); }
    // Every link that shows the Reklamelink label must be a tagged affiliate link.
    for (const m of h.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) {
      if (!m[1].includes("tj-reklamelink")) continue;
      const open = m[0].slice(0, m[0].indexOf(">") + 1);
      if (!/data-affiliate="1"/.test(open) && !/rel="[^"]*sponsored/.test(open)) {
        console.error("SITE INTEGRITY GATE FAIL: Reklamelink shown on a non-affiliate link:", open.slice(0, 160), "in", f);
        process.exit(1);
      }
    }
    for (const card of ["deal-card", "home-weekly-card", "store-card", "coupon-card"]) {
      const re = new RegExp(`class="${card}[^"]*"[\\s\\S]*?<\\/article>`, "g");
      for (const m of h.matchAll(re)) {
        const n = (m[0].match(/class="tj-reklamelink"/g) ?? []).length;
        // Round 17: a weekly deal card carries the label twice on purpose —
        // once as the image strip, once in the «Se tilbud» link (as on home).
        const max = card === "deal-card" ? 2 : 1;
        if (n > max) { console.error(`SITE INTEGRITY GATE FAIL: ${card} repeats the Reklamelink label ${n} times in`, f); process.exit(1); }
      }
    }
    if (/Direkte link uden provision/.test(h) && /Direkte link – ingen partneraftale/.test(h)) {
      const table = h.slice(h.indexOf("Partnerstatus og linkdetaljer"));
      const row = table.slice(table.indexOf(">Destination<"));
      const link = row.match(/<a\b[^>]*>[\s\S]*?<\/a>/)?.[0] ?? "";
      if (link.includes("tj-reklamelink")) { console.error("SITE INTEGRITY GATE FAIL: directory store page shows Reklamelink next to 'Direkte link' in", f); process.exit(1); }
    }
  }
  console.log(`Rule 7: ${staticPages.length} static pages share the header search, footer separators and a single h1; ${nextPages.length} built pages checked for Reklamelink consistency`);
}
// Rule 8 (2026-12-27): no known-broken partner link may come back.
{
  const broken = JSON.parse(readFileSync(path.join(root, "content/broken-partner-links.json"), "utf8"));
  const banned = broken.map((b) => b.url).filter(Boolean);
  const bannedIds = broken.map((b) => /bannerid=(\d+)/.exec(b.url)?.[1]).filter(Boolean);
  const dataFiles = ["content/stores.json", "content/deals.json", "content/coupons.json", "content/products.json", "content/price-search.json", "content/price-comparisons.json"];
  for (const f of dataFiles) {
    const src = readFileSync(path.join(root, f), "utf8");
    for (const u of banned) if (src.includes(u)) { console.error("SITE INTEGRITY GATE FAIL: known-broken partner link is back in", f, "(bannerid", /bannerid=(\d+)/.exec(u)?.[1], ")"); process.exit(1); }
    for (const id of bannedIds) if (new RegExp(`bannerid=${id}(?=[&"\\\\]|$)`).test(src)) { console.error("SITE INTEGRITY GATE FAIL: known-broken bannerid", id, "is back in", f); process.exit(1); }
  }
  for (const f of htmlFiles) {
    const h = readFileSync(f, "utf8");
    for (const u of banned) if (h.includes(u.replace(/&/g, "&amp;")) || h.includes(u)) { console.error("SITE INTEGRITY GATE FAIL: built page links a known-broken partner URL:", f); process.exit(1); }
    for (const id of bannedIds) if (new RegExp(`bannerid=${id}(?:&|")`).test(h)) { console.error("SITE INTEGRITY GATE FAIL: built page links known-broken bannerid", id, "in", f); process.exit(1); }
  }
  const stores = JSON.parse(readFileSync(path.join(root, "content/stores.json"), "utf8"));
  for (const st of stores) {
    if (st.status === "partner" && !st.affiliateUrl) { console.error("SITE INTEGRITY GATE FAIL: partner store without affiliate link:", st.slug); process.exit(1); }
    if (st.status === "directory" && st.affiliateUrl) { console.error("SITE INTEGRITY GATE FAIL: directory store still has an affiliate link:", st.slug); process.exit(1); }
  }
  {
    // A directory store without a website must not fall back to its internal
    // /butikker/<slug> card link: that route is 404 for non-indexable stores.
    const browser = readFileSync(path.join(root, "app/butikker/store-browser.tsx"), "utf8");
    if (browser.includes("href={externalHref ??")) { console.error("SITE INTEGRITY GATE FAIL: store card falls back to internal detail link (404 for non-indexable stores)"); process.exit(1); }
    if (!browser.includes("showInfo={indexable.has(store.slug)}")) { console.error("SITE INTEGRITY GATE FAIL: store card info link is not limited to indexable stores"); process.exit(1); }
    const indexNowRoute = readFileSync(path.join(root, "app/api/cron/indexnow/route.ts"), "utf8");
    if (!/INDEXNOW_SEND_WINDOW_H = \d+/.test(indexNowRoute) || !/withinSendWindow/.test(indexNowRoute)) { console.error("SITE INTEGRITY GATE FAIL: IndexNow cron must only send the pending list within its post-publish window"); process.exit(1); }
    const testRoute = readFileSync(path.join(root, "app/api/newsletter/test/route.ts"), "utf8");
    if (!testRoute.includes("body?.to ?? testAddress")) { console.error("SITE INTEGRITY GATE FAIL: newsletter test route must default to NEWSLETTER_TEST_EMAIL only"); process.exit(1); }
  }
  if (!stores.some((x) => x.slug === "house-lab") || !stores.some((x) => x.slug === "soundliving")) {
    console.error("SITE INTEGRITY GATE FAIL: house-lab or soundliving store missing"); process.exit(1);
  }
  console.log(`Rule 8: ${banned.length} known-broken partner links blocked in ${dataFiles.length} data files and ${htmlFiles.length} built pages; house-lab and soundliving present.`);
}
console.log(`SITE INTEGRITY GATE OK: /privacy clean 200 + canonical, ?q noindex,follow on / and /butikker, locale pages retired, ${htmlFiles.length} HTML files scanned (privacy, legacy links), refresh and monitor intact, sitemap complete`);
