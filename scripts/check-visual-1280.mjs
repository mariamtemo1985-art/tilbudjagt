#!/usr/bin/env node
/**
 * Round 13 (30 Dec 2026) desktop visual gate: 1280 × 900 and 1280 × 700 CSS px,
 * light and dark mode.
 *
 *  1. /butikker: store-card names, descriptions, specialties and the
 *     «Eksternt link – åbner i ny fane» note are shown in full (wrap), never
 *     clipped or line-clamped; the «Reklamelink» badge is a corner badge and
 *     does not squeeze the text column.
 *  2. / and /butikker: no «Menu» button next to the full desktop nav.
 *  3. First visit with the cookie banner open: the banner never covers the
 *     price-comparison search field (any viewport height).
 *  4. /guides: the «N redaktionelle guides» pill is not glued to the intro text.
 *  5. Home guide cards show the same date as /guides and the article.
 *  6. /ugens-tilbud: colour variants of one product are not shown back to back.
 *
 * Usage: node scripts/check-visual-1280.mjs [baseUrl]  (default http://127.0.0.1:3100)
 *        SHOTS_DIR=/tmp/shots saves full-page PNGs.
 */
import { mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { dealFamily } from "../lib/search-match.mjs";

const BASE = process.argv[2] ?? process.env.VISUAL_BASE ?? "http://127.0.0.1:3100";
const WIDTH = 1280;
const HEIGHTS = [900, 700];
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
      if ((st.webkitLineClamp || "") !== "none" && st.webkitLineClamp && st.webkitLineClamp !== "none")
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

const AUDIT_CONSENT = () => {
  const out = [];
  const banner = document.querySelector(".tj-consent");
  if (!banner) return ["CONSENT banner did not open on first visit"];
  const b = banner.getBoundingClientRect();
  if (b.height > innerHeight * 0.45) out.push(`CONSENT banner ${Math.round(b.height)}px > 45% of viewport`);
  const input = document.querySelector("#prissammenligning input, .ps-form input, .ps-row input");
  if (!input) out.push("PRICE search input not found");
  else {
    const r = input.getBoundingClientRect();
    const overlap = !(b.right <= r.left || b.left >= r.right || b.bottom <= r.top || b.top >= r.bottom);
    if (overlap) out.push(`CONSENT banner covers price search input (banner ${Math.round(b.top)}–${Math.round(b.bottom)}, input ${Math.round(r.top)}–${Math.round(r.bottom)})`);
    // also the field itself must be the top element at its centre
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
  return out;
};

const guideDates = (html) => {
  const map = new Map();
  const re = /href="(\/guides\/[a-z0-9-]+)"[\s\S]{0,600}?<\/a>/g;
  // pair each guide link with the first Danish date that follows it
  for (const m of html.matchAll(re)) {
    const after = html.slice(m.index, m.index + 4000);
    const d = /(\d{1,2}\. (?:januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december) \d{4})/.exec(after.replace(/<[^>]+>/g, " "));
    if (d && !map.has(m[1])) map.set(m[1], d[1]);
  }
  return map;
};

const browser = await chromium.launch();
for (const scheme of ["light", "dark"]) {
  // 1–3: accepted consent (no banner) for page audits
  for (const height of HEIGHTS) {
    const context = await browser.newContext({ viewport: { width: WIDTH, height }, colorScheme: scheme, deviceScaleFactor: 1 });
    await context.addInitScript(() => {
      localStorage.setItem("tilbudjagt_consent", JSON.stringify({ v: 1, analytics: false, marketing: false, ts: new Date().toISOString() }));
    });
    const page = await context.newPage();
    const run = async (route, fn) => {
      const res = await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 45000 });
      checks += 1;
      if (!res || !res.ok()) { problems.push(`${scheme} ${height} ${route}: HTTP ${res?.status()}`); return; }
      for (const f of await page.evaluate(fn)) problems.push(`${scheme} ${WIDTH}×${height} ${route}: ${f}`);
      if (shotsDir && height === 900) await page.screenshot({ path: `${shotsDir}/${scheme}-${WIDTH}${route.replace(/[\/.]/g, "_")}.png`, fullPage: true });
    };
    await run("/butikker", AUDIT_STORES);
    await run("/", AUDIT_HEADER);
    await run("/butikker", AUDIT_HEADER);
    await run("/guides", AUDIT_GUIDES);

    // first visit: banner must not cover the price search
    const fresh = await browser.newContext({ viewport: { width: WIDTH, height }, colorScheme: scheme });
    const fp = await fresh.newPage();
    const res = await fp.goto(BASE + "/", { waitUntil: "networkidle", timeout: 45000 });
    checks += 1;
    if (!res || !res.ok()) problems.push(`${scheme} ${height} / first visit: HTTP ${res?.status()}`);
    else {
      for (const f of await fp.evaluate(AUDIT_CONSENT)) problems.push(`${scheme} ${WIDTH}×${height} / first visit: ${f}`);
      if (shotsDir) await fp.screenshot({ path: `${shotsDir}/${scheme}-${WIDTH}${height}-first-visit.png` });
    }
    await fresh.close();
    await context.close();
  }

  // 5: home guide dates equal /guides dates; 6: weekly deals variety
  const context = await browser.newContext({ viewport: { width: WIDTH, height: 900 }, colorScheme: scheme });
  const page = await context.newPage();
  // stale catalogue rows (>48 h, hidden by lib/products.ts) are never rendered
  const stale = JSON.parse(readFileSync(new URL("../content/products.json", import.meta.url), "utf8"))
    .filter((r) => r.checkedAt && Date.now() - Date.parse(r.checkedAt) > 48 * 60 * 60 * 1000 && r.name)
    .map((r) => r.name);
  const home = await (await page.goto(BASE + "/", { waitUntil: "domcontentloaded" })).text();
  const butikkerText = await (await page.goto(BASE + "/butikker", { waitUntil: "domcontentloaded" })).text();
  for (const name of stale) {
    if (home.includes(name) || butikkerText.includes(name)) problems.push(`${scheme} stale catalogue row «${name}» shown as current`);
  }
  const guides = await (await page.goto(BASE + "/guides", { waitUntil: "domcontentloaded" })).text();
  checks += 5;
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
    const a = dealFamily(dealHtml[i - 1]);
    const b = dealFamily(dealHtml[i]);
    if (a === b) problems.push(`${scheme} weekly deals: same-product variants back to back «${dealHtml[i - 1].title}» / «${dealHtml[i].title}»`);
  }
  await context.close();
}
await browser.close();

if (problems.length) {
  console.error(`FAIL: desktop visual gate at ${WIDTH}px found ${problems.length} problem(s) after ${checks} checks:`);
  for (const p of problems.slice(0, 80)) console.error(" - " + p);
  process.exit(1);
}
console.log(`DESKTOP VISUAL GATE OK: ${checks} checks at ${WIDTH}×900/700 light+dark (store cards, menu button, first-visit consent vs price search, guides pill, guide dates, deal variety)`);
