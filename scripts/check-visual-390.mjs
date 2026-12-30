#!/usr/bin/env node
/**
 * Round 11 (29 Dec 2026) visual gate: exactly 390 × 844 CSS px (phone width
 * requested by the owner), in light and dark mode.
 *
 *  - nothing fixed on the left/right viewport edge covers content;
 *  - every card has readable text (contrast ≥ 4.5, ≥ 3 for large/bold text);
 *  - no clipped single-line text (search, store card, Reklamelink bar);
 *  - shared header with brand + visible search icon + menu button;
 *  - footer separators never start a line; newsletter label and 44px consent.
 *
 * Usage: node scripts/check-visual-390.mjs [baseUrl]   (default http://127.0.0.1:3100)
 *        SHOTS_DIR=/tmp/shots saves PNG screenshots for the human review.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { ROUND17_AUDIT } from "./round17-audits.mjs";

const BASE = process.argv[2] ?? process.env.VISUAL_BASE ?? "http://127.0.0.1:3100";
const WIDTH = 390;
const HEIGHT = 844;
const ROUTES = [
  "/", "/butikker", "/guides", "/rabatkoder", "/ugens-tilbud", "/annoncering",
  "/butikker/house-lab", "/butikker/hugcare", "/guides/indeklima-om-vinteren-paa-budget",
  "/privacy", "/about.html", "/cookies.html",
];
const shotsDir = process.env.SHOTS_DIR ?? null;
if (shotsDir) mkdirSync(shotsDir, { recursive: true });

const problems = [];

const AUDIT = () => {
  const parse = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || "");
    if (!m) return null;
    const [r, g, b, a = "1"] = m[1].split(/[ ,/]+/).filter(Boolean);
    return { r: +r, g: +g, b: +b, a: +a };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const bgOf = (el) => {
    let acc = null;
    for (let n = el; n; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (!c || c.a === 0) continue;
      acc = acc ? over(acc, c) : c;
      if (c.a >= 0.999) break;
    }
    return acc ?? { r: 255, g: 255, b: 255, a: 1 };
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const out = [];
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none" && +st.opacity > 0.05;
  };
  const label = (el) => {
    const id = el.id ? `#${el.id}` : "";
    const cls = typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
    return `${el.tagName.toLowerCase()}${id}${cls} «${(el.textContent || "").trim().slice(0, 40)}»`;
  };

  // 1. fixed elements on the left/right edge
  for (const el of document.querySelectorAll("body *")) {
    const st = getComputedStyle(el);
    if (st.position !== "fixed" && st.position !== "sticky") continue;
    if (!visible(el)) continue;
    if (el.closest("[role=dialog]")) continue; // the consent banner itself is allowed
    const r = el.getBoundingClientRect();
    const onEdge = r.left <= 1 || r.right >= innerWidth - 1;
    if (onEdge && r.height > 20) out.push(`EDGE-FIXED ${label(el)} ${Math.round(r.width)}×${Math.round(r.height)}`);
  }

  // 2. contrast on cards and key secondary text
  const CONTRAST_TARGETS = ".coupon-card, .deal-card, .store-card, .store-detail-card, .partner-card, .feature-card, .advertise-card, .guide-card, .category-tile, .category-card, .category-pill, .deal-row, .store-seo-links a, .store-deals-compact, .home-newsletter, .card, .tc-card, .bf-card, .gh-card, .tj-consent";
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const t = walker.currentNode;
    const text = t.textContent.trim();
    if (text.length < 2) continue;
    const el = t.parentElement;
    if (!el || !visible(el) || seen.has(el)) continue;
    if (!el.closest(CONTRAST_TARGETS)) continue;
    if (el.closest(".sr-only, [aria-hidden=true]")) continue;
    seen.add(el);
    const st = getComputedStyle(el);
    const fg = parse(st.color);
    if (!fg) continue;
    const bg = bgOf(el);
    const size = parseFloat(st.fontSize);
    const large = size >= 24 || (size >= 18.66 && +st.fontWeight >= 700);
    const min = large ? 3 : 4.5;
    const c = ratio(over(fg, bg), bg);
    if (c < min) out.push(`CONTRAST ${c.toFixed(2)} < ${min} ${label(el)}`);
  }

  // 3. clipped single-line text
  for (const el of document.querySelectorAll("body *")) {
    const st = getComputedStyle(el);
    if (!visible(el)) continue;
    if (st.overflowX !== "hidden" && st.overflow !== "hidden") continue;
    if (st.whiteSpace !== "nowrap") continue;
    if ((el.textContent || "").trim().length < 3) continue;
    if (el.closest(".footer nav, .guides-topics, .sr-only")) continue;
    if (el.scrollWidth > el.clientWidth + 1) out.push(`CLIPPED ${label(el)} ${el.scrollWidth}>${el.clientWidth}`);
  }

  // 4. header: brand + visible search icon + menu button
  const header = document.querySelector("header[data-site-header]");
  if (!header) out.push("HEADER missing");
  else {
    if (!header.querySelector(".brand")) out.push("HEADER no brand");
    const icon = header.querySelector(".search-btn svg");
    if (!icon || !visible(icon)) out.push("HEADER search icon not visible");
    const menu = header.querySelector(".menu-btn");
    if (!menu || !visible(menu)) out.push("HEADER menu button not visible");
  }

  // 5. footer separators never start a line; newsletter label + consent target
  for (const span of document.querySelectorAll(".footer nav span + span")) {
    const before = getComputedStyle(span, "::before").content;
    const beforeRect = span.getBoundingClientRect();
    const link = span.querySelector("a, button");
    const lr = link?.getBoundingClientRect();
    if (before && before !== "none" && lr && lr.width > 0) {
      const lineTop = Math.round(lr.top);
      // separator (inside span, nowrap) must be on the same line as its link
      const r = document.createRange();
      r.selectNodeContents(span);
      const rects = [...r.getClientRects()].filter((x) => x.width > 0);
      if (rects.length > 1 && Math.round(rects[0].top) !== lineTop) out.push(`FOOTER separator alone at line start before «${link.textContent.trim()}»`);
    }
    if (beforeRect.width > innerWidth) out.push("FOOTER span wider than screen");
  }
  // 1. consent opens from a footer link on every static page; never from the header menu
  if (document.body.classList.contains("site-static") && !document.querySelector("footer [data-open-consent]")) out.push("COOKIE footer consent link missing");
  if (document.querySelector(".header [data-open-consent]")) out.push("COOKIE consent link must not sit in the header menu");
  const emailLabel = document.querySelector('label[for="home-newsletter-email"]');
  if (!getComputedStyle(document.body).getPropertyValue("--ink").trim()) out.push("CSS not loaded (token --ink missing)");
  if (location.pathname === "/") {
    if (!emailLabel || !visible(emailLabel)) out.push("NEWSLETTER no visible e-mail label");
    const consent = document.querySelector(".home-newsletter-consent");
    if (consent && consent.getBoundingClientRect().height < 44) out.push(`NEWSLETTER consent target ${Math.round(consent.getBoundingClientRect().height)}px < 44px`);
  }
  return out;
};

const browser = await chromium.launch();
let checks = 0;
for (const scheme of ["light", "dark"]) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, colorScheme: scheme, deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    localStorage.setItem("tilbudjagt_consent", JSON.stringify({ v: 1, analytics: false, marketing: false, ts: new Date().toISOString() }));
  });
  const page = await context.newPage();
  for (const route of ROUTES) {
    const res = await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 45000 });
    checks += 1;
    if (!res || !res.ok()) { problems.push(`${scheme} ${route}: HTTP ${res?.status()}`); continue; }
    const found = await page.evaluate(AUDIT);
    for (const f of found) problems.push(`${scheme} ${WIDTH}px ${route}: ${f}`);
    const r17 = await page.evaluate(ROUND17_AUDIT, route);
    for (const f of r17) problems.push(`${scheme} ${WIDTH}px ${route} r17: ${f}`);
    if (shotsDir) await page.screenshot({ path: `${shotsDir}/${scheme}${route.replace(/[\/.]/g, "_")}.png`, fullPage: true });
  }
  // first visit with the consent banner open (round 14): bottom bar, never
  // covering the header, logo, nav, menu/search buttons or the price search.
  const fresh = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, colorScheme: scheme });
  const page2 = await fresh.newPage();
  for (const route of ["/", "/about.html"]) {
    await page2.goto(BASE + route, { waitUntil: "networkidle" });
    checks += 1;
    const found = await page2.evaluate(() => {
      const out = [];
      const d = document.querySelector(".tj-consent");
      if (!d) return ["no banner"];
      const b = d.getBoundingClientRect();
      if (b.height > innerHeight * 0.5) out.push(`banner covers ${Math.round((b.height / innerHeight) * 100)}% of the screen`);
      if (b.bottom < innerHeight - 24) out.push(`banner is not a bottom bar (bottom ${Math.round(b.bottom)})`);
      const header = document.querySelector("header[data-site-header]");
      if (header && b.top < header.getBoundingClientRect().bottom) out.push("banner covers the header");
      for (const sel of [".header .brand", ".brand-mark", ".header .nav", ".header .vip-btn", ".header .menu-btn", ".header .search-btn", "#prissammenligning input", ".ps-form input", ".ps-row input"]) {
        for (const el of document.querySelectorAll(sel)) {
          const cs = getComputedStyle(el);
          if (cs.display === "none" || cs.visibility === "hidden") continue;
          const r = el.getBoundingClientRect();
          const vTop = Math.max(r.top, 0), vBottom = Math.min(r.bottom, innerHeight);
          if (r.width <= 0 || vBottom <= vTop) continue;
          if (!(b.right <= r.left || b.left >= r.right || b.bottom <= vTop || b.top >= vBottom))
            out.push(`banner intersects ${sel} (${Math.round(b.top)}–${Math.round(b.bottom)} vs ${Math.round(r.top)}–${Math.round(r.bottom)})`);
        }
      }
      return out;
    });
    for (const f of found) problems.push(`${scheme} ${WIDTH}px ${route} first visit: consent ${f}`);
  }
  await context.close();
}
await browser.close();

if (problems.length) {
  console.error(`FAIL: visual gate at ${WIDTH}×${HEIGHT} found ${problems.length} problem(s) after ${checks} page checks:`);
  for (const p of problems.slice(0, 80)) console.error(" - " + p);
  process.exit(1);
}
console.log(`VISUAL GATE OK: ${checks} page checks at ${WIDTH}×${HEIGHT} in light and dark (edge-fixed, contrast, clipping, header, footer, newsletter)`);
