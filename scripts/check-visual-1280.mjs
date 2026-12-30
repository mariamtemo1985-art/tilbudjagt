#!/usr/bin/env node
/**
 * Desktop/wide visual gate: 1280 × 900 and 1920 × 1080 CSS px, light and dark.
 * (Round 13, 30 Dec 2026; extended in round 14.)
 *
 *  1. /butikker: store-card names, descriptions, specialties and the
 *     «Eksternt link – åbner i ny fane» note are shown in full (wrap), never
 *     clipped or line-clamped; the «Reklamelink» badge never squeezes or
 *     covers the text column.
 *  2. One header on every page (round 14): the static/legal pages
 *     (/about.html, /contact.html, /privacy, /cookies.html, /vilkaar.html,
 *     /saadan-vaelger-vi-tilbud.html) have exactly the computed header of the
 *     Next.js pages — nav on one line (never wrapped), «Søg» and
 *     «Tilbudsbrev» never broken over two lines, same visibility of the
 *     Menu button, search button and nav.
 *  3. / and /butikker: no «Menu» button next to the full desktop nav.
 *  4. First visit with the cookie banner open: the banner is a bottom bar and
 *     never intersects the header, the logo, the nav, the «Tilbudsbrev» or
 *     «Søg» buttons or the price-comparison search field (visible parts).
 *  5. /guides: the «N redaktionelle guides» pill is not glued to the intro.
 *  6. Home guide cards show the same date as /guides.
 *  7. /ugens-tilbud: colour variants of one product are not shown back to back.
 *  8. Stale catalogue rows (>48 h, hidden by lib/products.ts) are not rendered.
 *
 * Usage: node scripts/check-visual-1280.mjs [baseUrl]  (default http://127.0.0.1:3100)
 *        SHOTS_DIR=/tmp/shots saves PNGs.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { ROUND17_AUDIT } from "./round17-audits.mjs";
import { dealFamily } from "../lib/search-match.mjs";

const BASE = process.argv[2] ?? process.env.VISUAL_BASE ?? "http://127.0.0.1:3100";
const VIEWPORTS = [[1280, 900], [1920, 1080]];
const STATIC_ROUTES = ["/about.html", "/contact.html", "/privacy", "/cookies.html", "/vilkaar.html", "/saadan-vaelger-vi-tilbud.html"];
const shotsDir = process.env.SHOTS_DIR ?? null;
if (shotsDir) mkdirSync(shotsDir, { recursive: true });
const problems = [];
let checks = 0;

const AUDIT_STORES = () => {
  const out = [];
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none";
  };
  for (const card of document.querySelectorAll(".store-card")) {
    if (!vis(card)) continue;
    const body = card.querySelector(".store-card-body");
    const name = body?.querySelector("strong");
    if (!body || !name) continue;
    const label = (name.textContent || "").trim().slice(0, 40);
    if (body.getBoundingClientRect().width < 140) out.push(`STORE body only ${Math.round(body.getBoundingClientRect().width)}px wide «${label}»`);
    for (const el of [name, ...body.querySelectorAll("small, .store-external-note, .store-visit")]) {
      if (!el || !vis(el)) continue;
      const st = getComputedStyle(el);
      if (st.overflow === "hidden" && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1))
        out.push(`STORE clipped ${el.tagName.toLowerCase()}.${el.className.split(/\s+/)[0]} «${el.textContent.trim().slice(0, 40)}» ${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight}`);
      if (st.whiteSpace === "nowrap" && el.scrollWidth > el.clientWidth + 1)
        out.push(`STORE nowrap-clipped «${el.textContent.trim().slice(0, 40)}» ${el.scrollWidth}>${el.clientWidth}`);
      if (st.webkitLineClamp && st.webkitLineClamp !== "none")
        out.push(`STORE line-clamp ${st.webkitLineClamp} «${el.textContent.trim().slice(0, 40)}»`);
    }
    const badge = card.querySelector(".tj-reklamelink");
    if (badge && vis(badge)) {
      const st = getComputedStyle(badge);
      const br = badge.getBoundingClientRect();
      if (st.position !== "absolute") out.push(`STORE badge squeezes text column (${st.position}) «${label}»`);
      for (const el of body.querySelectorAll("strong, small, .store-external-note, .store-visit")) {
        if (!vis(el)) continue;
        const r = el.getBoundingClientRect();
        if (!(br.right <= r.left || br.left >= r.right || br.bottom <= r.top || br.top >= r.bottom))
          out.push(`STORE badge covers «${el.textContent.trim().slice(0, 40)}» «${label}»`);
      }
    }
  }
  return out;
};

const AUDIT_HEADER = () => {
  const out = [];
  const menu = document.querySelector(".header .menu-btn");
  const nav = document.querySelector(".header .nav");
  const vis = (el) => el && getComputedStyle(el).display !== "none" && el.getBoundingClientRect().width > 0;
  if (!vis(nav)) out.push("HEADER desktop nav not visible");
  if (vis(menu)) out.push("HEADER duplicate Menu button visible next to desktop nav");
  return out;
};

// Round 14: one header everywhere + no wrapped nav, no vertical «Søg», no split «Tilbudsbrev».
const HEADER_SIGNATURE = () => {
  const out = [];
  const q = (s) => document.querySelector(".header " + s);
  const st = (el, p) => (el ? getComputedStyle(el).getPropertyValue(p) : "missing");
  const rect = (el) => (el ? el.getBoundingClientRect() : { x: -1, y: -1, width: 0, height: 0 });
  const vis = (el) => !!el && getComputedStyle(el).display !== "none" && rect(el).width > 0;
  const header = document.querySelector("header[data-site-header]");
  if (!header) return { problems: ["HEADER missing"], sig: null };
  const brand = q(".brand"), mark = q(".brand-mark"), nav = q(".nav"), vip = q(".vip-btn"), menu = q(".menu-btn"), search = q(".search-btn");
  if (!brand || !mark || !nav || !vip || !menu || !search) return { problems: ["HEADER element missing"], sig: null };
  // nav on one line
  const tops = [...nav.querySelectorAll("a")].map((a) => Math.round(rect(a).top));
  if (new Set(tops).size > 1) out.push(`HEADER nav wraps onto ${new Set(tops).size} lines`);
  if (st(nav, "flex-wrap") !== "nowrap") out.push(`HEADER nav flex-wrap ${st(nav, "flex-wrap")}`);
  if (rect(nav).height > 48) out.push(`HEADER nav ${Math.round(rect(nav).height)}px high (wrapped?)`);
  // Søg: single line, not squeezed vertically
  if (vis(search)) {
    const t = search.querySelector(".search-btn-text");
    const sr = rect(search);
    if (sr.height > 48) out.push(`HEADER «Søg» button ${Math.round(sr.height)}px high (vertical)`);
    if (t && getComputedStyle(t).display !== "none") {
      const lh = parseFloat(st(t, "line-height")) || 16;
      if (rect(t).height > lh * 1.6) out.push(`HEADER «Søg» text on several lines (${Math.round(rect(t).height)}px)`);
      if (sr.width < sr.height) out.push("HEADER «Søg» button squeezed");
    }
  }
  // Tilbudsbrev: one line
  const vt = vip.querySelector(".vip-btn-text");
  if (rect(vip).height > 48) out.push(`HEADER «Tilbudsbrev» ${Math.round(rect(vip).height)}px high (split)`);
  if (vt && getComputedStyle(vt).display !== "none") {
    const lh = parseFloat(st(vt, "line-height")) || 16;
    if (rect(vt).height > lh * 1.6) out.push(`HEADER «Tilbudsbrev» text split over lines (${Math.round(rect(vt).height)}px)`);
    const r = document.createRange(); r.selectNodeContents(vt);
    if ([...r.getClientRects()].filter((x) => x.width > 0).length > 1) out.push("HEADER «Tilbudsbrev» text split over lines");
  }
  const sig = {
    height: Math.round(rect(header).height),
    navDisplay: st(nav, "display"), navSize: st(nav, "font-size"), navWeight: st(nav, "font-weight"), navColor: st(nav, "color"), navGap: st(nav, "gap"),
    menuDisplay: st(menu, "display"), searchDisplay: st(search, "display"),
    vipBg: st(vip, "background-color"), vipColor: st(vip, "color"), vipSize: st(vip, "font-size"), vipPadding: st(vip, "padding"),
    brandSize: st(brand, "font-size"), brandWeight: st(brand, "font-weight"),
    markW: Math.round(rect(mark).width), markH: Math.round(rect(mark).height),
  };
  return { problems: out, sig };
};

const AUDIT_CONSENT = () => {
  const out = [];
  const banner = document.querySelector(".tj-consent");
  if (!banner) return ["CONSENT banner did not open on first visit"];
  const b = banner.getBoundingClientRect();
  if (b.bottom < innerHeight - 24) out.push(`CONSENT banner is not a bottom bar (bottom ${Math.round(b.bottom)} < ${innerHeight - 24})`);
  if (b.top < 0) out.push(`CONSENT banner taller than the viewport (top ${Math.round(b.top)})`);
  const header = document.querySelector("header[data-site-header]");
  if (header && b.top < header.getBoundingClientRect().bottom) out.push(`CONSENT banner covers the header (banner top ${Math.round(b.top)}, header bottom ${Math.round(header.getBoundingClientRect().bottom)})`);
  const protectedSel = [".header .brand", ".brand-mark", ".header .nav", ".header .vip-btn", ".header .vip-btn-text", ".header .menu-btn", ".header .search-btn", "#prissammenligning input", ".ps-form input", ".ps-row input"];
  for (const sel of protectedSel) {
    for (const el of document.querySelectorAll(sel)) {
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const r = el.getBoundingClientRect();
      // only what the visitor actually sees at first load
      const vTop = Math.max(r.top, 0), vBottom = Math.min(r.bottom, innerHeight);
      if (r.width <= 0 || vBottom <= vTop) continue;
      const overlap = !(b.right <= r.left || b.left >= r.right || b.bottom <= vTop || b.top >= vBottom);
      if (overlap) out.push(`CONSENT banner intersects ${sel} (banner ${Math.round(b.top)}–${Math.round(b.bottom)}, element ${Math.round(r.top)}–${Math.round(r.bottom)})`);
    }
  }
  const input = document.querySelector("#prissammenligning input, .ps-form input, .ps-row input");
  if (!input) {
    // static/legal pages have no price search; the banner must stay a bottom bar
    if (!(b.bottom >= innerHeight - 24 && b.top > 0)) out.push("CONSENT banner not a bottom bar");
  } else {
    const r = input.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (hit && !input.contains(hit) && hit !== input && !banner.contains(hit)) out.push(`PRICE search input not clickable (${hit.tagName.toLowerCase()}.${hit.className})`);
  }
  return out;
};

const AUDIT_GUIDES = () => {
  const out = [];
  const pill = document.querySelector(".guides-hero .guides-count");
  const intro = pill?.previousElementSibling;
  if (!pill) return ["GUIDES count pill missing"];
  const gap = intro ? pill.getBoundingClientRect().top - intro.getBoundingClientRect().bottom : 0;
  if (gap < 10) out.push(`GUIDES count pill glued to intro (gap ${Math.round(gap)}px < 10px)`);
  // round 15: 12px horizontal gap between the pill and «Sådan tjekker vi tilbud og butikker»
  const link = pill.nextElementSibling;
  if (!link || !link.matches("a.text-link")) return [...out, "GUIDES method link missing after count pill"];
  const p = pill.getBoundingClientRect(), l = link.getBoundingClientRect();
  const hGap = l.left - p.right;
  if (hGap < 11) out.push(`GUIDES pill/method link horizontal gap ${Math.round(hGap)}px < 12px`);
  if (hGap > 16) out.push(`GUIDES pill/method link horizontal gap ${Math.round(hGap)}px > 12px`);
  if (l.top >= p.bottom || l.bottom <= p.top) out.push("GUIDES method link not on the pill's line");
  return out;
};

const guideDates = (html) => {
  const map = new Map();
  const re = /href="(\/guides\/[a-z0-9-]+)"[\s\S]{0,600}?<\/a>/g;
  for (const m of html.matchAll(re)) {
    const after = html.slice(m.index, m.index + 4000);
    const d = /(\d{1,2}\. (?:januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december) \d{4})/.exec(after.replace(/<[^>]+>/g, " "));
    if (d && !map.has(m[1])) map.set(m[1], d[1]);
  }
  return map;
};

const staleNames = JSON.parse(readFileSync(new URL("../content/products.json", import.meta.url), "utf8"))
  .filter((r) => r.checkedAt && Date.now() - Date.parse(r.checkedAt) > 48 * 60 * 60 * 1000 && r.name)
  .map((r) => r.name);

const browser = await chromium.launch();
for (const scheme of ["light", "dark"]) {
  for (const [WIDTH, HEIGHT] of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, colorScheme: scheme, deviceScaleFactor: 1 });
    await context.addInitScript(() => {
      localStorage.setItem("tilbudjagt_consent", JSON.stringify({ v: 1, analytics: false, marketing: false, ts: new Date().toISOString() }));
    });
    const page = await context.newPage();
    const go = async (route) => {
      const res = await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 45000 });
      checks += 1;
      if (!res || !res.ok()) { problems.push(`${scheme} ${WIDTH}×${HEIGHT} ${route}: HTTP ${res?.status()}`); return null; }
      return res;
    };
    const run = async (route, fn) => {
      if (!(await go(route))) return null;
      const r = await page.evaluate(fn);
      for (const f of Array.isArray(r) ? r : r.problems) problems.push(`${scheme} ${WIDTH}×${HEIGHT} ${route}: ${f}`);
      const r17 = await page.evaluate(ROUND17_AUDIT, route);
      for (const f of r17) problems.push(`${scheme} ${WIDTH}×${HEIGHT} ${route} r17: ${f}`);
      return r;
    };
    await run("/butikker", AUDIT_STORES);
    await run("/", AUDIT_HEADER);
    await run("/butikker", AUDIT_HEADER);

    // round 14: header parity — every static page must carry the Next.js header
    await go("/");
    const reference = (await page.evaluate(HEADER_SIGNATURE)).sig;
    if (!reference) problems.push(`${scheme} ${WIDTH}×${HEIGHT} /: header signature missing`);
    for (const route of STATIC_ROUTES) {
      const r = await run(route, HEADER_SIGNATURE);
      if (!r || !r.sig || !reference) continue;
      for (const k of Object.keys(reference)) {
        if (r.sig[k] !== reference[k]) problems.push(`${scheme} ${WIDTH}×${HEIGHT} ${route}: header differs from / at ${k}: «${r.sig[k]}» ≠ «${reference[k]}»`);
      }
      if (shotsDir) await page.screenshot({ path: `${shotsDir}/${scheme}-${WIDTH}${route.replace(/[\/.]/g, "_")}.png`, clip: { x: 0, y: 0, width: WIDTH, height: Math.min(HEIGHT, 420) } });
    }

    await run("/guides", AUDIT_GUIDES);
    for (const route of ["/ugens-tilbud", "/guides", "/butikker", "/rabatkoder"]) {
      if (!(await go(route))) continue;
      for (const f of await page.evaluate(ROUND17_AUDIT, route)) problems.push(`${scheme} ${WIDTH}×${HEIGHT} ${route} r17: ${f}`);
    }

    // first visit: bottom banner must not cover header/logo/nav/buttons/search
    for (const route of ["/", "/about.html"]) {
      const fresh = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, colorScheme: scheme });
      const fp = await fresh.newPage();
      const res = await fp.goto(BASE + route, { waitUntil: "networkidle", timeout: 45000 });
      checks += 1;
      if (!res || !res.ok()) problems.push(`${scheme} ${WIDTH}×${HEIGHT} ${route} first visit: HTTP ${res?.status()}`);
      else {
        const found = await fp.evaluate(AUDIT_CONSENT);
        for (const f of found) problems.push(`${scheme} ${WIDTH}×${HEIGHT} ${route} first visit: ${f}`);
        if (shotsDir && route === "/") await fp.screenshot({ path: `${shotsDir}/${scheme}-${WIDTH}${HEIGHT}-first-visit.png` });
      }
      await fresh.close();
    }
    await context.close();
  }

  // home guide dates equal /guides dates; weekly deals variety; no stale rows
  const context = await browser.newContext({ viewport: { width: VIEWPORTS[0][0], height: VIEWPORTS[0][1] }, colorScheme: scheme });
  const page = await context.newPage();
  const home = await (await page.goto(BASE + "/", { waitUntil: "domcontentloaded" })).text();
  const butikkerText = await (await page.goto(BASE + "/butikker", { waitUntil: "domcontentloaded" })).text();
  const guides = await (await page.goto(BASE + "/guides", { waitUntil: "domcontentloaded" })).text();
  checks += 5;
  for (const name of staleNames) {
    if (home.includes(name) || butikkerText.includes(name)) problems.push(`${scheme} stale catalogue row «${name}» shown as current`);
  }
  const gd = guideDates(guides);
  const hd = guideDates(home);
  let compared = 0;
  for (const [slug, date] of hd) {
    if (!gd.has(slug)) continue;
    compared += 1;
    if (gd.get(slug) !== date) problems.push(`${scheme} guide date ${slug}: home «${date}» ≠ /guides «${gd.get(slug)}»`);
  }
  if (compared < 2) problems.push(`${scheme} guide date check compared only ${compared} guide(s)`);
  const dealHtml = await page.goto(BASE + "/ugens-tilbud", { waitUntil: "domcontentloaded" }).then(() => page.$$eval(".deal-card", (els) => els.map((el) => ({ title: el.querySelector("h3")?.textContent?.trim() || "", store: el.querySelector(".deal-store")?.textContent?.trim() || "" }))));
  if (dealHtml.length < 5) problems.push(`${scheme} weekly deals: only ${dealHtml.length} cards found`);
  for (let i = 1; i < dealHtml.length; i++) {
    if (dealFamily(dealHtml[i - 1]) === dealFamily(dealHtml[i])) problems.push(`${scheme} weekly deals: same-product variants back to back «${dealHtml[i - 1].title}» / «${dealHtml[i].title}»`);
  }
  await context.close();
}
await browser.close();

if (problems.length) {
  console.error(`FAIL: desktop visual gate found ${problems.length} problem(s) after ${checks} checks:`);
  for (const p of problems.slice(0, 80)) console.error(" - " + p);
  process.exit(1);
}
console.log(`DESKTOP VISUAL GATE OK: ${checks} checks at ${VIEWPORTS.map(([w, h]) => w + "×" + h).join(", ")} light+dark (store cards, unified header incl. static pages, menu button, bottom consent bar vs header/logo/nav/buttons/search, guides pill, guide dates, deal variety, stale rows)`);
