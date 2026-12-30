#!/usr/bin/env node
/**
 * Round 11 (29 Dec 2026): the owner abolished recurring defects instead of
 * patching them every round. This gate fails the build if any of them comes back.
 *
 *  1. No fixed vertical cookie tab (class «tj-consent-fab») in code, CSS, JS or HTML.
 *  2. No white/cream card template: card selectors in globals.css use var(--white).
 *  3. /about.html, /privacy, /cookies.html, /contact.html, /vilkaar.html and
 *     /saadan-vaelger-vi-tilbud.html use one stylesheet (site-static.css) with the
 *     same header (brand, search icon, menu) and the footer cookie link, and no
 *     own <style> template.
 *  4. Store copy never says a code was removed/unverified while that store has a
 *     visible, dated coupon.
 *  5. A seasonal guide whose season has ended (lib/seasonal.ts) is not promoted
 *     on the homepage.
 *  6. Newsletter: visible label for the e-mail field.
 *  7. Guide price tables: data older than 48 h only with the visible stale notice.
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const fail = (m) => errors.push(m);
const read = (p) => readFileSync(path.resolve(root, p), "utf8");

function walk(dir) {
  const out = [];
  if (!existsSync(path.resolve(root, dir))) return out;
  for (const e of readdirSync(path.resolve(root, dir), { withFileTypes: true })) {
    if (["node_modules", ".next", ".git"].includes(e.name)) continue;
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) out.push(...walk(rel));
    else out.push(rel);
  }
  return out;
}

// 1. cookie tab
for (const file of [...walk("app"), ...walk("components"), ...walk("lib"), ...walk("public")]) {
  if (!/\.(tsx?|m?js|jsx?|css|html)$/.test(file)) continue;
  if (read(file).includes("tj-consent-fab")) fail(`${file}: the fixed vertical cookie tab («tj-consent-fab») is abolished; use the footer link «Cookieindstillinger»`);
}
// every page can reopen consent from the footer
if (!read("components/site-footer.tsx").includes("CookieSettingsLink")) fail("components/site-footer.tsx: footer must offer «Cookieindstillinger»");

// 2. white/cream card template
const css = read("app/globals.css");
const CARD = /(^|[,\s])(\.coupon-card|\.deal-card|\.store-card|\.store-detail-card|\.partner-card|\.feature-card|\.advertise-card|\.guide-card|\.category-tile|\.category-card|\.category-pill|\.filter-chip|\.deal-row|\.store-seo-links a|\.store-deals-compact|\.notfound-grid a)(\s|$|,|:)/;
for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  const sel = m[1].trim();
  const body = m[2];
  if (!CARD.test(sel)) continue;
  const bg = /background(?:-color)?:\s*(#fff\b|#ffffff\b|#fff4df|#fbfdf9|#f7faf6|white)/i.exec(body);
  if (bg) fail(`app/globals.css: «${sel}» uses a hard-coded light card background (${bg[1]}); cards must use var(--white) so dark mode stays dark`);
}

// 3. static pages: one template
const STATIC = ["about.html", "privacy.html", "cookies.html", "contact.html", "vilkaar.html", "saadan-vaelger-vi-tilbud.html"];
for (const name of STATIC) {
  const html = read(`public/${name}`);
  if (/<style[\s>]/i.test(html)) fail(`public/${name}: own <style> template is abolished; link /css/site-static.css`);
  if (!html.includes('href="/css/site-static.css"')) fail(`public/${name}: must link the shared /css/site-static.css`);
  const header = /<header[^>]*data-site-header="1"[^>]*>([\s\S]*?)<\/header>/.exec(html)?.[1] ?? "";
  if (!header) fail(`public/${name}: no shared site header (data-site-header)`);
  else {
    if (!header.includes('class="brand"')) fail(`public/${name}: header without logo`);
    if (!header.includes('class="search-btn"') || !/<circle/.test(header)) fail(`public/${name}: header without a visible search icon`);
    if (!header.includes('class="menu-btn"')) fail(`public/${name}: header without the menu button`);
  }
  if (!html.includes("footer-cookie-btn")) fail(`public/${name}: footer without «Cookieindstillinger»`);
}
const staticCss = read("public/css/site-static.css");
if (!staticCss.includes("prefers-color-scheme: dark")) fail("public/css/site-static.css: no dark mode; the static pages would keep a light template");
if (!read("public/js/consent-static.js").includes("data-open-consent")) fail("public/js/consent-static.js: footer cookie link is not wired");

// 4. store copy vs visible coupons
const coupons = JSON.parse(read("content/coupons.json"));
const storePages = JSON.parse(read("content/store-pages.json"));
const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen" }).format(new Date());
const REMOVED = /taget ud|ikke kunnet bekræfte|viser ingen rabatkode|er fjernet/i;
for (const c of coupons) {
  if (c.hidden || !c.verifiedAt || c.verifiedAt > today) continue;
  if (c.expiresAt && c.expiresAt < today) continue;
  const page = storePages.find((p) => p.slug === c.slug);
  if (!page) continue;
  const text = JSON.stringify(page);
  if (REMOVED.test(text)) fail(`content/store-pages.json (${c.slug}): says the code was removed or is unverified, but ${c.code} is visible and verified ${c.verifiedAt}`);
  const about = (page.sections ?? []).find((s) => /Om rabatkoden/i.test(s.heading ?? ""));
  if (about && !JSON.stringify(about).includes(c.code)) fail(`content/store-pages.json (${c.slug}): «Om rabatkoden» does not name the visible code ${c.code}`);
}

// 5. seasonal promotion after its season
const seasonalSrc = read("lib/seasonal.ts");
const seasons = [...seasonalSrc.matchAll(/slug:\s*"([^"]+)",\s*until:\s*"([^"]+)"/g)].map((m) => ({ slug: m[1], until: m[2] }));
if (!seasons.length) fail("lib/seasonal.ts: no seasonal promotions defined (expected at least the Christmas guides)");
const homeSrc = read("app/page.tsx");
if (!homeSrc.includes("isSeasonalPromotionActive")) fail("app/page.tsx: homepage must drop finished-season guides (isSeasonalPromotionActive)");
// Round 17: the guide list follows the update date (newest first) instead of
// sinking a finished season to the end; it must still never be promoted.
const gsrc = read("components/pages/guides-page.tsx");
if (!gsrc.includes("guideUpdatedMs(b.updated) - guideUpdatedMs(a.updated)")) fail("components/pages/guides-page.tsx: guides must be sorted by update date, newest first");
if (!gsrc.includes("!isSeasonalPromotionActive(guide.slug)")) fail("components/pages/guides-page.tsx: finished-season guides must never be featured/promoted");
const guidesSrc = read("components/pages/guides-page.tsx");
if (!guidesSrc.includes("seasonalPast: !isSeasonalPromotionActive")) fail("components/pages/guides-page.tsx: finished-season guides must be labelled (seasonalPast)");
if (!read("components/guides-list-filter.tsx").includes("guide-season-past")) fail("components/guides-list-filter.tsx: finished-season badge «Sæsonen er forbi» missing");
const homeHtmlPath = ".next/server/app/index.html";
if (existsSync(path.resolve(root, homeHtmlPath))) {
  const homeHtml = read(homeHtmlPath);
  for (const s of seasons) {
    if (new Date(s.until).getTime() < Date.now() && homeHtml.includes(`/guides/${s.slug}`)) fail(`${homeHtmlPath}: still promotes finished-season guide ${s.slug} (season ended ${s.until})`);
  }
} else {
  fail(`${homeHtmlPath}: build output missing; run npm run build first`);
}

// 6. newsletter visible label
const homePageSrc = read("components/pages/home-page.tsx");
if (!homePageSrc.includes('htmlFor="home-newsletter-email"') || !homePageSrc.includes('id="home-newsletter-email"')) fail("components/pages/home-page.tsx: newsletter e-mail field needs a visible label");
if (!/\.home-newsletter-form label\.home-newsletter-consent\{min-height:44px/.test(css)) fail("app/globals.css: newsletter consent target must be at least 44px");

// 7. guide prices max 48 h without a visible notice
const priceSearch = JSON.parse(read("content/price-search.json"));
const newestRow = Math.max(...priceSearch.items.map((row) => Date.parse(row[4])).filter(Number.isFinite));
const dataAgeH = (Date.now() - newestRow) / 3_600_000;
if (!read("components/guide-price-picks.tsx").includes('data-price-stale="1"')) fail("components/guide-price-picks.tsx: no visible 48 h stale notice for guide prices");
if (dataAgeH > 48) console.log(`note: price-search.json is ${dataAgeH.toFixed(1)} h old; every guide table with it shows the stale notice.`);

// Every stylesheet must parse cleanly: balanced braces and no stray declarations
// after a rule's closing brace (a broken file silently drops all later rules).
const cssFiles = ["app/globals.css", ...readdirSync("public/css").filter((f) => f.endsWith(".css")).map((f) => `public/css/${f}`)];
for (const f of cssFiles) {
  const css = readFileSync(f, "utf8");
  const depth = [...css].reduce((d, ch) => d + (ch === "{" ? 1 : ch === "}" ? -1 : 0), 0);
  if (depth !== 0) errors.push(`CSS-VALID ${f}: unbalanced braces (${depth})`);
  if (/\}\s*[a-z-]+\s*:\s*[^;{}]+;\s*[^@\/*}]/i.test(css)) errors.push(`CSS-VALID ${f}: stray declaration after a closing brace`);
}
if (errors.length) {
  console.error(`FAIL: abolished-element gate found ${errors.length} problem(s):`);
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}
console.log(`ABOLISHED-ELEMENTS GATE OK: no cookie tab, token cards, one static template (${STATIC.length} pages), store copy matches visible coupons, ${seasons.length} seasonal rule(s), newsletter label, guide-price notice (data ${dataAgeH.toFixed(1)} h old)`);
