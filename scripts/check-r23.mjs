#!/usr/bin/env node
/**
 * Round 23 gate (2 Jan 2027). Fails if any defect found in the 2 Jan audit
 * comes back. Static checks read the source; HTTP checks read the built site
 * (BASE, default http://127.0.0.1:3100; the live run uses VISUAL_BASE).
 */
import { readFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";

const BASE = (process.env.BASE_URL || process.env.VISUAL_BASE || "http://127.0.0.1:3100").replace(/\/$/, "");
const root = process.cwd();
const errors = [];
const fail = (m) => errors.push(m);
const read = (p) => readFileSync(`${root}/${p}`, "utf8");
const has = (p) => existsSync(`${root}/${p}`);

// R23_HTTP=0 skips the HTTP part (used by the negative tests for source rules,
// so a running build is not needed for every injected defect).
const HTTP_ON = process.env.R23_HTTP !== "0";
async function page(path) {
  if (!HTTP_ON) return { status: 200, headers: new Headers(), html: "", skipped: true };
  const res = await fetch(`${BASE}${path}`, { headers: { "cache-control": "no-cache" }, redirect: "follow" });
  return { status: res.status, headers: res.headers, html: await res.text() };
}
const text = (html) => html
  .replace(/<script[\s\S]*?<\/script>/gi, " ")
  .replace(/<style[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ")
  .replace(/&amp;/g, "&")
  .replace(/\s+/g, " ");

// ---------- 1. Labels: no partner-ads link without gating, no «Reklamelink» before consent
{
  const guard = read("public/js/affiliate-guard.js");
  if (!/data-tj-links/.test(guard)) fail("1: affiliate-guard.js no longer marks html[data-tj-links]");
  const css = read("app/globals.css");
  if (!/html\[data-tj-links="on"\] (?::is\(\.tj-reklamelink,\.tj-direct-label\)|\.tj-reklamelink)/.test(css)) fail("1: globals.css does not hide .tj-reklamelink until consent");
  const detail = read("app/butikker/[slug]/store-detail.tsx");
  if (!/className=\{partner \? "partner-cta tj-affiliate-cta"/.test(detail) || !/data-affiliate=\{partner \? "1" : undefined\}/.test(detail))
    fail("1: store partner CTA lost data-affiliate/class tj-affiliate-cta");
  const NET = /(^|\.)(partner-ads\.com|awin1\.com|adtraction\.com)([/?]|$)/i;
  for (const path of HTTP_ON ? ["/", "/butikker", "/butikker/house-lab", "/ugens-tilbud", "/rabatkoder", "/tilbud/mobiltelefoner"] : []) {
    const { status, html } = await page(path);
    if (status !== 200) { fail(`1: ${path} HTTP ${status}`); continue; }
    const anchors = html.match(/<a\b[^>]*>/g) || [];
    for (const a of anchors) {
      const href = (/\bhref="([^"]*)"/.exec(a) || [])[1] || "";
      if (!NET.test(href)) continue;
      if (!/data-affiliate="1"/.test(a)) fail(`1: ${path} has a network link without data-affiliate: ${href.slice(0, 80)}`);
    }
  }
}

// ---------- 2. Cookie banner: auto-show without a choice, text never clamped, «Luk» close
{
  const banner = read("components/ConsentBanner.tsx");
  if (!/const \[open, setOpen\] = useState\(true\)/.test(banner)) fail("2: ConsentBanner does not open by default");
  if (!/stored\) setOpen\(false\)/.test(banner)) fail("2: ConsentBanner no longer hides after a stored choice");
  if (!/tj-consent-close-text">Luk/.test(banner)) fail("2: ConsentBanner close button has no visible «Luk»");
  const staticJs = read("public/js/consent-static.js");
  if (!/tj-consent-close-text">Luk/.test(staticJs)) fail("2: consent-static.js close button has no visible «Luk»");
  for (const f of ["app/globals.css", "public/css/consent-static.css"]) {
    const css = read(f);
    // The phone rule is overridden (not removed) by the Round 23 block; the
    // browser proof (check:visual:r23 scrollHeight) checks the real result.
    if (/\.tj-consent-body\{[^}]*-webkit-line-clamp:(?!none)/.test(css)) fail(`2: ${f} clamps .tj-consent-body`);
    if (!/html:not\(\[data-tj-links="on"\]\) (?::is\(\.tj-reklamelink,\.tj-direct-label\)|\.tj-reklamelink)\{display:none!important\}/.test(css)) fail(`2: ${f} lost the rule that hides «Reklamelink» before consent`);
  }
  if (!/freshTs\(c\.ts\)/.test(read("lib/consent.ts"))) fail("2: lib/consent.ts no longer checks the consent date");
}

// ---------- 3. Search: labelled controls, no URL rewrite while typing, count explained
{
  const ps = read("components/pages/price-search.tsx");
  for (const id of ["ps-store", "ps-max", "ps-sort"]) if (!new RegExp(`id="${id}"`).test(ps)) fail(`3: price-search select #${id} missing`);
  const typingEffect = ps.slice(ps.indexOf("if (!hydrated.current) return;"), ps.indexOf("const onSubmit"));
  if (/updateQueryUrl\(/.test(typingEffect)) fail("3: typing still rewrites the search URL");
  if (!/updateQueryUrl\(q, true\)/.test(ps)) fail("3: submit no longer writes ?q=");
  if (!/Butiksoversigten på \/butikker viser alle/.test(ps)) fail("3: search does not explain its store count against /butikker");
  if (!/directoryCount=\{directoryCount\}/.test(read("app/page.tsx"))) fail("3: homepage does not pass directoryCount");
  if (!/not aktuelt|ikke aktuelle tilbud/.test(read("components/pages/price-compare.tsx"))) fail("3: example cards are not labelled as not current deals");
}

// ---------- 4. Coupons: expiry always shown, no internal wording, week with year, prices formatted
{
  const coupons = JSON.parse(read("content/coupons.json"));
  for (const c of coupons) {
    if (c.hidden) continue;
    if (!c.expires || !String(c.expires).trim()) fail(`4: coupon ${c.code} has no expires field`);
    if (/Partner-ads-programoplysninger|matcher ejerens/.test(c.description)) fail(`4: coupon ${c.code} description still uses internal wording`);
  }
  const dir = read("components/coupon-directory.tsx");
  if (!/Udløbsdato: ikke oplyst i partnerprogrammet/.test(dir)) fail("4: coupon card does not state a missing expiry");
  if (!/Gyldig til: \$\{coupon.expires\}/.test(dir)) fail("4: coupon card does not state the expiry date");
  const weekly = read("components/pages/ugens-tilbud-page.tsx");
  if (!/uge \$\{isoWeek.week\}, \$\{isoWeek.year\}/.test(weekly)) fail("4: «Uge» label lost its year");
  const detail = read("app/butikker/[slug]/store-detail.tsx");
  if (/\{deal\.(old)?[pP]rice\} kr\./.test(detail)) fail("4: store detail prints raw prices without separators");
}

// ---------- 5. Store directory: no typo, chips carry counts
{
  const files = execSync("git grep -l Bækpatron -- components app lib content public 2>/dev/null || true", { cwd: root }).toString().trim();
  if (files) fail(`5: typo «Bækpatron» in ${files}`);
  const sb = read("app/butikker/store-browser.tsx");
  if (!/filter-count/.test(sb)) fail("5: category chips have no store count");
}

// ---------- 6. Seasonal guides: finished season never first; gift guide cleaned
{
  const seasonal = read("lib/seasonal.ts");
  if (!/julemad-uden-overforbrug/.test(seasonal)) fail("6: Christmas-food guide is not seasonal");
  const gp = read("components/pages/guides-page.tsx");
  if (!/seasonalRank\(a.slug\) - seasonalRank\(b.slug\)/.test(gp)) fail("6: /guides no longer ranks finished seasons last");
  const guides = JSON.parse(read("content/guides-2026-q4.json"));
  const gift = guides.find((g) => g.slug === "julegaver-under-300-kroner");
  const heads = gift.sections.map((s) => s.heading.replace(/^\d+\.\s*/, "").split(/[:–]/)[0].trim().toLowerCase());
  if (new Set(heads).size !== heads.length) fail("6: gift guide still has duplicate sections");
  for (const t of gift.pricePicks || []) if (/[Pp]owerbank/.test(JSON.stringify(t.picks))) fail("6: gift guide still shows a powerbank table");
  const picks = read("components/guide-price-picks.tsx");
  if (!/fresh\.map\(\(\{ pick, row \}\)/.test(picks)) fail("6: guide price table lists empty «ikke i feeds» rows again");
  if (!/table-scroll/.test(picks)) fail("6: guide price table has no scroll wrapper");
  if (!/partner-status-table-wrap[\s\S]{0,80}<table/.test(read("app/butikker/[slug]/store-detail.tsx"))) fail("6: store status table lost its wrapper");
}

// ---------- 7. Danish only: English UI words in page text
{
  const EN = /\b(the|and|search results|sign up|log in|read more|shop now|buy now|share this|add to cart|cookie settings|privacy policy|terms of service)\b/i;
  for (const path of HTTP_ON ? ["/", "/butikker", "/rabatkoder", "/guides", "/ugens-tilbud", "/tilbud", "/vip", "/annoncering", "/redaktion", "/butikker/house-lab", "/about.html", "/contact.html", "/privacy"] : []) {
    const { status, html } = await page(path);
    if (status !== 200) { fail(`7: ${path} HTTP ${status}`); continue; }
    const body = text((html.match(/<body[\s\S]*<\/body>/i) || [""])[0]).replace(/Cookieindstillinger|Cookiepolitik/g, "");
    const m = EN.exec(body);
    if (m) fail(`7: ${path} shows English «${m[0]}»`);
  }
}

// ---------- 8. Navigation, theme switch, newsletter field, back links
{
  const header = read("components/site-header.tsx");
  if (!/<ThemeToggle \/>/.test(header)) fail("8: header has no theme switch");
  if (!/href: "\/tilbud", label: "Alle tilbud"/.test(header)) fail("8: header menu is missing «Alle tilbud»");
  const layout = read("app/layout.tsx");
  if (!/tjThemeInit/.test(layout)) fail("8: layout lost the pre-paint theme script");
  if (!/html\[data-tj-theme="dark"\]/.test(read("app/globals.css"))) fail("8: no forced-dark CSS for the switch");
  const footer = read("components/site-footer.tsx");
  const footerLinks = [...footer.matchAll(/href: "([^"]+)", label:/g)].map((m) => m[1]);
  const navLinks = [...header.matchAll(/href: "([^"]+)", label:/g)].map((m) => m[1]);
  for (const f of ["/tilbud", "/butikker", "/guides", "/rabatkoder", "/ugens-tilbud"]) if (!navLinks.includes(f)) fail(`8: menu misses ${f} that the footer has`);
  if (footerLinks.length < navLinks.length) fail("8: footer lost links the menu has");
  for (const f of ["public/about.html", "public/contact.html", "public/privacy.html", "public/vilkaar.html", "public/cookies.html", "public/saadan-vaelger-vi-tilbud.html"]) {
    const h = read(f);
    if (!/<a href="\/ugens-tilbud">Ugens tilbud<\/a><a href="\/tilbud">Alle tilbud<\/a>/.test(h)) fail(`8: ${f} menu misses «Alle tilbud»`);
    if (!/theme-toggle\.js/.test(h) || !/tilbudjagt_theme/.test(h)) fail(`8: ${f} has no theme switch`);
  }
  for (const f of ["app/globals.css", "public/css/site-static.css"]) {
    if (!/:user-invalid/.test(read(f))) fail(`8: ${f} lost the :user-invalid newsletter rule`);
    if (!/\.back-link\{white-space:nowrap/.test(read(f))) fail(`8: ${f} lost back-link rules`);
  }
  const home = await page("/");
  if (HTTP_ON && !/data-tj-theme-toggle="1"/.test(home.html)) fail("8: homepage header renders no theme button");
  const guide = await page("/guides/legetoej-i-hverdagen");
  if (guide.status !== 200) fail(`8: guide page HTTP ${guide.status}`);
  else if (HTTP_ON && !/class="text-link back-link" href="\/guides"/.test(guide.html)) fail("8: guide back link markup missing");
}

// ---------- 9. Sitemap, 404, legal dates
{
  const sm = await page("/sitemap.xml");
  if (HTTP_ON) {
    if (sm.status !== 200) fail(`9: sitemap HTTP ${sm.status}`);
    const locs = [...sm.html.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    for (const must of ["/vip", "/butikker/house-lab", "/butikker/soundliving", "/tilbud", "/butikker"]) if (!locs.some((u) => u.endsWith(must))) fail(`9: sitemap misses ${must}`);
    if (locs.length < 60) fail(`9: sitemap lists only ${locs.length} URLs`);
    const nf = await page("/denne-side-findes-ikke-r23");
    if (nf.status !== 404) fail(`9: 404 page returns ${nf.status}`);
    else {
      const links = (nf.html.match(/data-site-footer-links="1"[\s\S]*?<\/nav>/) || [""])[0];
      const n = (links.match(/<a /g) || []).length;
      if (n < 15) fail(`9: 404 footer has only ${n} links`);
      if (!/id="ps-input"|Søg/.test(nf.html)) fail("9: 404 page has no search");
    }
  }
  if (!/url: "https:\/\/www\.tilbudjagt\.dk\/vip"/.test(read("app/sitemap.ts"))) fail("9: sitemap source lost /vip");
  if (/opdateret: 14\. december 2026/.test(read("public/saadan-vaelger-vi-tilbud.html"))) fail("9: saadan page shows an older date than the legal pages");
  for (const f of ["public/privacy.html", "public/vilkaar.html", "public/cookies.html", "public/about.html", "public/contact.html", "public/saadan-vaelger-vi-tilbud.html"]) {
    if (!/17\. december 2026/.test(read(f))) fail(`9: ${f} has no 17. december 2026 update date`);
  }
}

// ---------- 10. Preventive: headers, size, alt text, duplicate titles
{
  const home = await page("/");
  for (const [h, v] of Object.entries(HTTP_ON ? {
    "x-content-type-options": "nosniff",
    "x-frame-options": "SAMEORIGIN",
    "referrer-policy": "strict-origin-when-cross-origin",
    "strict-transport-security": "max-age=",
  } : {})) {
    const got = home.headers.get(h) || "";
    if (!got.toLowerCase().includes(v.toLowerCase())) fail(`10: header ${h} missing on live/${BASE}`);
  }
  if (HTTP_ON && !/camera=\(\)/.test(home.headers.get("permissions-policy") || "")) fail("10: Permissions-Policy header missing");
  const cfg = read("next.config.ts");
  for (const h of ["X-Content-Type-Options", "Permissions-Policy", "X-Frame-Options"]) if (!cfg.includes(h)) fail(`10: next.config.ts lost ${h}`);
  if (HTTP_ON && home.html.length > 400_000) fail(`10: homepage HTML ${home.html.length} bytes > 400 KB`);
  const pages = HTTP_ON ? ["/", "/butikker", "/rabatkoder", "/guides", "/ugens-tilbud", "/butikker/house-lab", "/vip", "/tilbud", "/annoncering"] : [];
  const titles = new Map();
  for (const path of pages) {
    const { html } = await page(path);
    const imgs = html.match(/<img\b[^>]*>/g) || [];
    for (const img of imgs) if (!/\balt="/.test(img)) fail(`10: ${path} has an <img> without alt`);
    const t = (/<title>([^<]*)<\/title>/.exec(html) || [])[1];
    if (!t) fail(`10: ${path} has no <title>`);
    else if (titles.has(t)) fail(`10: duplicate title «${t}» on ${titles.get(t)} and ${path}`);
    else titles.set(t, path);
  }
  if (!has(".git")) fail("10: repository backup (git history) missing");
}

if (errors.length) {
  for (const e of errors) console.error("FAIL", e);
  process.exit(1);
}
console.log(`check:r23 OK (${BASE})`);
