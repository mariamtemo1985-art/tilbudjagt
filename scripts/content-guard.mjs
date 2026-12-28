#!/usr/bin/env node
/**
 * TilbudJagt content preflight ("publish blocker").
 *
 * Fails (exit 1) when data or rendered pages would break the site's honesty
 * rules:
 *   - deals undated or older than 48 hours, duplicate or truncated titles,
 *     raw HTML entities (&trade; etc.), double tracking links
 *   - coupons expired, undated (no "Tjekket" date) or raw entities
 *   - deals / coupon pages that would be published empty
 *   - pages missing the unified navigation (menu button + links) or footer
 *   - unprovable claims ("alle danske butikker", "bedste priser", ...)
 *   - pages whose <title> is too long or duplicated
 *
 * Usage:
 *   node scripts/content-guard.mjs                 # data checks only
 *   BASE_URL=http://localhost:3100 node scripts/content-guard.mjs   # + page checks
 *
 * In the daily workflow the data checks run BEFORE the commit, so bad data is
 * never published and the last valid dated data stays live. Page checks run
 * after `next build` + `next start`.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { titleIssue } from "./product-policy.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => JSON.parse(readFileSync(join(ROOT, "content", f), "utf8"));
const MAX_AGE_H = 48;
const errors = [];
const warn = [];
const fail = (m) => errors.push(m);
const ENT_RE = /&(trade|reg|nbsp|hellip|ndash|mdash|rsquo|lsquo|rdquo|ldquo|copy|deg|times|eacute);/i;
const CLAIMS = [
  /alle danske butikker/i, /bedste priser/i, /Danmarks bedste/i, /verdens bedste/i,
  /de bedste tilbud i Danmark/i, /billigst i hele Danmark/i,
];
const now = Date.now();
const ageH = (iso) => (now - new Date(iso).getTime()) / 36e5;
const dk = (d) => new Date(d).toLocaleString("da-DK", { timeZone: "Europe/Copenhagen" });

/* ---------- data checks ---------- */
function checkData() {
  const deals = read("deals.json");
  if (!Array.isArray(deals) || deals.length === 0) fail("deals.json is empty or invalid");
  const seen = new Map();
  for (const d of deals) {
    const id = `${d.storeSlug}: ${d.title}`;
    if (!d.checkedAt || !Number.isFinite(new Date(d.checkedAt).getTime())) fail(`deal without valid date: ${id}`);
    else if (ageH(d.checkedAt) > MAX_AGE_H) fail(`deal older than ${MAX_AGE_H}h (${dk(d.checkedAt)}): ${id}`);
    if (ENT_RE.test(d.title || "")) fail(`raw HTML entity in deal title: ${id}`);
    if (!(d.price > 0)) fail(`deal without price: ${id}`);
    const u = d.url || "";
    if ((u.match(/klikbanner\.php/g) || []).length > 1) fail(`double tracking link: ${id}`);
    if (/[&?]u=/.test(u)) warn.push(`deal URL has redirect wrapper: ${id}`);
    if (seen.has(id)) fail(`duplicate deal: ${id}`); else seen.set(id, 1);
    if (d.title && d.title.length > 120) fail(`truncated/overlong deal title (${d.title.length}): ${id}`);
    const issue = titleIssue(d.title || "");
    if (issue) fail(`unclean feed title (${issue}): ${id} – run scripts/clean-feed-titles.mjs`);
  }
  if (new Set(deals.map((d) => d.storeSlug)).size < 3) fail("deals from fewer than 3 stores");
  const meta = read("deals-meta.json");
  if (!meta.checkedAt) fail("deals-meta.json has no checkedAt");
  if (deals.length && ageH(meta.checkedAt) > MAX_AGE_H) fail("deals-meta checkedAt older than 48h");

  const coupons = read("coupons.json");
  const cmeta = read("coupons-meta.json");
  if (!cmeta.checkedAt) fail("coupons-meta.json has no checkedAt (visible check date)");
  else if (ageH(cmeta.checkedAt) > MAX_AGE_H) warn.push(`coupons last checked ${ageH(cmeta.checkedAt).toFixed(0)}h ago (${dk(cmeta.checkedAt)})`);
  if (!Array.isArray(coupons) || coupons.length === 0) fail("coupons.json is empty");
  const cs = new Map();
  for (const c of coupons) {
    const id = `${c.store}: ${c.title}`;
    if (ENT_RE.test(`${c.title} ${c.description}`)) fail(`raw HTML entity in coupon: ${id}`);
    if (c.expires && /^\d{4}-\d{2}-\d{2}/.test(c.expires) && new Date(c.expires).getTime() < now) fail(`expired coupon still listed: ${id} (${c.expires})`);
    if (!c.expires) fail(`coupon without expiry text: ${id}`);
    if (c.hidden === false && (!c.verifiedAt || !/^https:\/\//.test(String(c.verifiedSource ?? "")))) fail(`visible coupon without dated source: ${id}`);
    if (!c.code) fail(`coupon without code: ${id}`);
    if (cs.has(id)) fail(`duplicate coupon: ${id}`); else cs.set(id, 1);
  }

  const idx = read("price-search.json");
  if (!idx.items || idx.items.length < 100) fail(`price-search.json too small (${idx.items?.length ?? 0})`);
  if (!idx.checkedAt || ageH(idx.checkedAt) > MAX_AGE_H) fail(`price-search checkedAt older than 48h (${idx.checkedAt})`);
  for (const it of idx.items) {
    if (ENT_RE.test(it[1])) { fail(`raw HTML entity in search index: ${it[1]}`); break; }
    const issue = titleIssue(it[1]);
    if (issue) { fail(`unclean feed title in search index (${issue}): ${it[1]}`); break; }
  }
  const products = read("products.json");
  for (const product of products) {
    const issue = titleIssue(product.name || "");
    if (issue) { fail(`unclean feed title in catalogue (${issue}): ${product.name}`); break; }
  }

  const guides = read("guides-2026-q4.json");
  const gs = new Set();
  for (const g of guides) {
    if (gs.has(g.slug)) fail(`duplicate guide slug: ${g.slug}`); else gs.add(g.slug);
    const words = g.sections.reduce((n, s) => n + s.paragraphs.join(" ").split(/\s+/).length, 0);
    if (words < 400) fail(`guide too thin (${words} words): ${g.slug}`);
    if (ENT_RE.test(JSON.stringify(g))) fail(`raw HTML entity in guide: ${g.slug}`);
  }
  const srcFile = readFileSync(join(ROOT, "lib", "guide-sources.ts"), "utf8");
  const noSrc = guides.filter((g) => (!g.sources || !g.sources.length) && !srcFile.includes(g.slug)).map((g) => g.slug);
  if (noSrc.length) warn.push(`guides without own sources: ${noSrc.join(", ")}`);
  const missingOg = guides.filter((g) => !existsSync(join(ROOT, "public", "guides", `og-${g.slug}.png`))).map((g) => g.slug);
  if (missingOg.length) fail(`guides without own OG image (run scripts/make-guide-og.py): ${missingOg.join(", ")}`);
  if (!gs.has("julegaver-under-300-kroner")) warn.push("planned guide julegaver-under-300-kroner not present");
}

/* ---------- page checks ---------- */
async function get(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { redirect: "manual" });
      return r;
    } catch (e) {
      if (i === 2) throw e;
      await new Promise((res) => setTimeout(res, 800));
    }
  }
}
const NAV = ["/rabatkoder", "/ugens-tilbud", "#prissammenligning", "/butikker", "/guides", "/about.html", "/contact.html"];
const FOOT = ["/rabatkoder", "/ugens-tilbud", "#prissammenligning", "/guides", "/butikker", "/about.html", "/contact.html", "/privacy.html", "/vilkaar.html", "/cookies.html"];

const INDEXABLE = new Set((readFileSync(join(ROOT, "lib", "indexable-stores.ts"), "utf8").match(/Set\(\[([\s\S]*?)\]\)/) || [,""])[1].match(/"[a-z0-9-]+"/g)?.map((x) => x.slice(1, -1)) || []);
const SKIP_LINK = /^(\/api|\/go|\/_next|\/feed|\/sitemap|\/robots|\/ads|https?:|mailto:|tel:|#)/;

/* ---------- regression pins (round 6): cookie FAB, search examples, guide links, stray email text ---------- */
const PUBLIC_HTML = readdirSync(join(ROOT, "public")).filter((f) => f.endsWith(".html"));
const GUIDE_GIFT = "julegaver-under-300-kroner";
const GIFT_SOURCES = [
  "https://forbrug.dk/pressemeddelelser/2026/20261104-klar-til-julehandlen-2026-kend-dine-forbrugerrettigheder",
  "https://taenk.dk/raadgivning/rettigheder/gavekort-tilgodebevis",
];

function checkStaticPins() {
  for (const f of PUBLIC_HTML) {
    const s = readFileSync(join(ROOT, "public", f), "utf8");
    if (/content="[^"]*<a /i.test(s)) fail(`${f}: markup inside an HTML attribute (stray text before the header)`);
    if (/"email":\s*"<a/i.test(s)) fail(`${f}: markup inside JSON-LD email`);
    if (/<a [^>]*><a /i.test(s)) fail(`${f}: nested <a> anchors`);
    if (/href="\/(?:https?:)?\/\//i.test(s)) fail(`${f}: broken "/https://" link`);
  }
  const guide = readFileSync(join(ROOT, "components", "pages", "guide-page.tsx"), "utf8");
  if (!/function contentHref\([\s\S]{0,400}https\?:/.test(guide)) fail("guide-page.tsx: contentHref must pass absolute URLs through unchanged");
  const compare = readFileSync(join(ROOT, "components", "pages", "price-compare.tsx"), "utf8");
  if (!compare.includes("compare-example-badge") || !compare.includes("compare-examples-note")) fail("price-compare.tsx: default examples must be labelled (Eksempel)");
  for (const css of ["app/globals.css", "public/css/consent-static.css"]) {
    const c = readFileSync(join(ROOT, css), "utf8");
    const fab = c.match(/\.tj-consent-fab\{([^}]*)\}/);
    if (!fab) { fail(`${css}: .tj-consent-fab rule missing`); continue; }
    if (!/left:0;/.test(fab[1]) || !/width:14px/.test(fab[1])) fail(`${css}: cookie FAB must be the 14px edge tab (no text overlap)`);
  }
  for (const f of [join("components", "ConsentBanner.tsx"), join("public", "js", "consent-static.js")]) {
    if (!readFileSync(join(ROOT, f), "utf8").includes("tj-consent-fab-text")) fail(`${f}: FAB label missing`);
  }
}

async function checkPages(base) {
  const linkStatus = new Map();
  const sm = await get(`${base}/sitemap.xml`);
  if (!sm || sm.status !== 200) return fail(`sitemap not 200 (${sm?.status})`);
  const xml = await sm.text();
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace("https://www.tilbudjagt.dk", ""));
  if (urls.length < 20) fail(`sitemap has only ${urls.length} urls`);
  const titles = new Map();
  let checked = 0;
  const queue = urls.slice();
  while (queue.length) {
    const batch = queue.splice(0, 6);
    const res = await Promise.all(batch.map(async (p) => {
      const r = await get(base + p);
      return { p, r, html: r && r.status === 200 ? await r.text() : "" };
    }));
    for (const { p, r, html } of res) {
      checked++;
      if (!r || r.status !== 200) { fail(`${p}: status ${r?.status}`); continue; }
      const isRedirectTarget = /<meta[^>]+http-equiv="?refresh/i.test(html);
      if (isRedirectTarget) { warn.push(`${p}: client redirect in sitemap`); continue; }
      const t = html.match(/<title>([^<]*)<\/title>/i)?.[1]?.replace(/&amp;/g, "&") ?? "";
      if (t.length > 100) fail(`${p}: <title> ${t.length} chars`); else if (t.length > 75) warn.push(`${p}: long <title> (${t.length} chars)`);
      if (titles.has(t)) fail(`duplicate <title> on ${p} and ${titles.get(t)}`); else titles.set(t, p);
      if (!/<header[^>]*data-site-header/i.test(html)) fail(`${p}: missing unified header (data-site-header)`);
      if (!/data-menu-toggle|menu-toggle|menu-btn|aria-label="[^"]*menu/i.test(html)) fail(`${p}: missing menu button`);
      if (!/<footer[^>]*data-site-footer/i.test(html)) fail(`${p}: missing unified footer (data-site-footer)`);
      for (const l of NAV) if (!html.includes(`href="/${l}"`) && !html.includes(`href="${l}"`)) fail(`${p}: nav link ${l} missing`);
      for (const l of FOOT) if (!html.includes(`href="/${l}"`) && !html.includes(`href="${l}"`)) fail(`${p}: footer link ${l} missing`);
      if (/href="\/(?:https?:)?\/\//i.test(html)) fail(`${p}: broken "/https://" link in rendered HTML`);
      if (p === "/privacy.html") {
        const beforeH1 = html.slice(html.indexOf("<body"), html.search(/<h1[\s>]/i)).replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ");
        if (/support@|">/.test(beforeH1)) fail(`${p}: stray text above the page header`);
      }
      if (p === "/" && /class="home-compare-grid"/.test(html)) {
        const cards = (html.match(/class="compare-card"/g) || []).length;
        const badges = (html.match(/class="compare-example-badge"/g) || []).length;
        if (!html.includes('class="compare-examples-note"')) fail(`${p}: default comparison examples lack the "Eksempler" note`);
        if (badges < cards) fail(`${p}: ${cards} default comparison cards but only ${badges} "Eksempel" badges`);
        if (/class="home-compare-unit"/.test(html) && !html.includes("compare-example-badge")) fail(`${p}: unit-price block lacks the "Eksempel" badge`);
      }
      if (p === `/guides/${GUIDE_GIFT}`) {
        for (const u of GIFT_SOURCES) if (!html.includes(`href="${u}"`)) fail(`${p}: source link ${u} missing or malformed`);
      }
      const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'");
      for (const re of CLAIMS) { const m = text.match(re); if (!m) continue; const before = text.slice(Math.max(0, m.index - 12), m.index).toLowerCase(); if (before.includes("ikke")) continue; fail(`${p}: unprovable claim "${m[0]}"`); }
      const ent = text.match(ENT_RE); if (ent) fail(`${p}: raw HTML entity "${ent[0]}"`);
      if ((html.match(/klikbanner\.php/g) || []).length > 0) {
        for (const u of html.matchAll(/https?:[^"'\s>]*klikbanner\.php[^"'\s>]*/g)) {
          if ((u[0].match(/klikbanner\.php/g) || []).length > 1) { fail(`${p}: double tracking link`); break; }
        }
      }
      for (const l of new Set([...html.matchAll(/href="([^"#]+)"/g)].map((m) => m[1]))) {
        const href = l.replace(/&amp;/g, "&");
        if (SKIP_LINK.test(href) || href.endsWith(".xml") || href.endsWith(".txt") || href.endsWith(".png") || href.endsWith(".svg") || href.endsWith(".webp")) continue;
        const path = href.split("?")[0].split("#")[0] || "/";
        const m = path.match(/^\/butikker\/([a-z0-9-]+)$/);
        if (m && !INDEXABLE.has(m[1])) { fail(`${p}: link to non-existent store page /butikker/${m[1]}`); continue; }
        linkStatus.set(path, linkStatus.has(path) ? linkStatus.get(path) : null);
      }
      if (/ugens-tilbud|rabatkoder/.test(p)) {
        const empty = /Ingen verificerede tilbud endnu|Ingen akuelle koder/i.test(text);
        if (empty && !process.env.ALLOW_EMPTY) fail(`${p}: published empty deal/coupon page`);
      }
      if (p === "/rabatkoder") {
        const n = (html.match(/Tjekket /g) || []).length;
        const cards = (html.match(/class="coupon-card|data-coupon-card/g) || []).length;
        if (!n) fail(`${p}: no visible "Tjekket" check date`);
        if (cards && n < cards) warn.push(`${p}: ${cards} coupon cards but ${n} "Tjekket" labels`);
      }
      const dealTimes = [...html.matchAll(/class="[^"]*deal-checked[^"]*"[^>]*datetime="([^"]+)"/gi)].map((m) => m[1]);
      for (const iso of dealTimes) if (ageH(iso) > MAX_AGE_H) fail(`${p}: deal card older than 48h (${iso})`);
      if (/ugens-tilbud|^\/$/.test(p) && !dealTimes.length) fail(`${p}: no dated deal card visible`);
    }
  }
  const paths = [...linkStatus.keys()];
  while (paths.length) {
    const batch = paths.splice(0, 10);
    const rs = await Promise.all(batch.map(async (x) => ({ x, r: await get(base + x) })));
    for (const { x, r } of rs) {
      if (!r) { fail(`internal link ${x}: no response`); continue; }
      if (r.status >= 400) fail(`internal link ${x}: status ${r.status} (found on sitemap pages)`);
    }
  }
  console.log(`internal links checked: ${linkStatus.size}`);
  console.log(`pages checked: ${checked}`);
}

/* ---------- run ---------- */
try { checkStaticPins(); } catch (e) { fail(`static pin check error: ${e.message}`); }
try { checkData(); } catch (e) { fail(`data read error: ${e.message}`); }
if (process.env.BASE_URL) { try { await checkPages(process.env.BASE_URL); } catch (e) { fail(`page check error: ${e.message}`); } }
for (const w of warn) console.warn("WARN ", w);
if (errors.length) {
  console.error(`\nCONTENT GUARD FAILED (${errors.length}):`);
  for (const e of errors.slice(0, 60)) console.error(" -", e);
  process.exit(1);
}
console.log("CONTENT GUARD OK" + (process.env.BASE_URL ? " (data + pages)" : " (data)"));
