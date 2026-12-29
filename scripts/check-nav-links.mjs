#!/usr/bin/env node
/**
 * Round 12 (29 Dec 2026) full navigation gate: exactly 390 × 844 CSS px, light
 * and dark mode, on every page type.
 *
 * On each page it
 *   - opens the mobile menu and collects every header, menu and footer link;
 *   - fails when any internal link does not return HTTP 200 or lands on a page
 *     without real content (empty, 404/not-found, or fewer than MIN_CHARS of
 *     visible text);
 *   - fails unless the footer shows exactly one «Cookieindstillinger» and that
 *     link opens the consent dialog (Escape closes it).
 *
 * Usage: node scripts/check-nav-links.mjs [baseUrl]   (default http://127.0.0.1:3100)
 *        NAV_BASE=https://www.tilbudjagt.dk npm run check:nav   (live check)
 */
import { chromium } from "playwright";

const BASE = (process.argv[2] ?? process.env.NAV_BASE ?? process.env.VISUAL_BASE ?? "http://127.0.0.1:3100").replace(/\/$/, "");
const WIDTH = 390;
const HEIGHT = 844;
const MIN_CHARS = 200;
const ROUTES = [
  "/", "/butikker", "/guides", "/rabatkoder", "/ugens-tilbud", "/annoncering", "/vip",
  "/privacy", "/about.html", "/contact.html", "/cookies.html", "/vilkaar.html",
  "/saadan-vaelger-vi-tilbud.html", "/redaktion",
  "/butikker/house-lab", "/butikker/soundliving",
];
const baseHost = new URL(BASE).host;
const problems = [];
const seen = new Set();
const links = new Map(); // url -> Set(where)

const addLink = (href, where) => {
  if (!href || href.startsWith("#") || /^(mailto|tel|javascript):/i.test(href)) return;
  let u;
  try { u = new URL(href, BASE + "/"); } catch { return; }
  if (u.host !== baseHost) return;
  u.hash = "";
  const key = u.pathname + u.search;
  seen.add(key);
  if (!links.has(key)) links.set(key, new Set());
  links.get(key).add(where);
};

const browser = await chromium.launch();
let pages = 0;
let consentChecks = 0;
for (const scheme of ["light", "dark"]) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, colorScheme: scheme });
  // Consent already given, so the first-visit banner does not cover the footer;
  // the footer «Cookieindstillinger» must still open the settings dialog.
  await context.addInitScript(() => {
    localStorage.setItem("tilbudjagt_consent", JSON.stringify({ v: 1, analytics: false, marketing: false, ts: new Date().toISOString() }));
  });
  const page = await context.newPage();
  for (const route of ROUTES) {
    const res = await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 45000 });
    pages += 1;
    if (!res || !res.ok()) { problems.push(`${scheme} ${route}: HTTP ${res?.status()}`); continue; }
    const where = `${scheme} ${route}`;
    const header = page.locator("header").first();
    for (const a of await header.locator("a[href]").all()) addLink(await a.getAttribute("href"), `${where} header`);
    const menuButton = header.locator('button[aria-label="Menu"]');
    if (await menuButton.count()) {
      const nav = header.locator("nav").first();
      await menuButton.first().click();
      await page.waitForTimeout(150);
      if (!(await nav.isVisible())) problems.push(`${where}: mobile menu does not open`);
      for (const a of await nav.locator("a[href]").all()) addLink(await a.getAttribute("href"), `${where} menu`);
      const expanded = await menuButton.first().getAttribute("aria-expanded");
      if (expanded !== "true") problems.push(`${where}: menu button aria-expanded=${expanded}`);
      await menuButton.first().click();
    } else {
      problems.push(`${where}: no labelled menu button in the header`);
    }
    const footer = page.locator("footer").first();
    for (const a of await footer.locator("a[href]").all()) addLink(await a.getAttribute("href"), `${where} footer`);
    const cookieLinks = footer.locator("a, button").filter({ hasText: /^\s*Cookieindstillinger\s*$/ });
    const n = await cookieLinks.count();
    if (n !== 1) problems.push(`${where}: footer shows ${n} «Cookieindstillinger» links (expected 1)`);
    else {
      consentChecks += 1;
      await cookieLinks.first().click({ timeout: 5000 });
      await page.waitForTimeout(150);
      const dialog = page.locator(".tj-consent, [role='dialog'][aria-modal='true']").first();
      if (!(await dialog.isVisible())) problems.push(`${where}: «Cookieindstillinger» does not open the consent dialog`);
      else {
        await page.keyboard.press("Escape");
        await page.waitForTimeout(150);
        if (await dialog.isVisible()) problems.push(`${where}: Escape does not close the consent dialog`);
      }
    }
  }
  await context.close();
}
await browser.close();

// Every collected internal link must be a real 200 page with content.
for (const [href, from] of links) {
  const res = await fetch(BASE + href, { redirect: "follow", headers: { "user-agent": "TilbudJagt-nav-gate/1.0" } });
  const fromList = [...from].slice(0, 3).join("; ");
  if (res.status !== 200) { problems.push(`${href} (from ${fromList}): HTTP ${res.status}`); continue; }
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("text/html")) continue;
  const html = await res.text();
  const text = html.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (/<title>[^<]*(404|ikke fundet|not found)/i.test(html) || /Siden findes ikke|Siden kunne ikke findes/i.test(text)) {
    problems.push(`${href} (from ${fromList}): 404/not-found page`);
  } else if (text.length < MIN_CHARS) {
    problems.push(`${href} (from ${fromList}): only ${text.length} characters of content`);
  }
}

if (problems.length) {
  console.error(`NAV GATE FAIL at ${WIDTH}×${HEIGHT}: ${problems.length} problem(s)`);
  for (const p of problems.slice(0, 80)) console.error(" - " + p);
  process.exit(1);
}
console.log(`NAV GATE OK: ${pages} pages at ${WIDTH}×${HEIGHT} light+dark, ${links.size} distinct internal header/menu/footer links all HTTP 200 with content, ${consentChecks} single footer «Cookieindstillinger» links open and close the consent dialog (${BASE})`);
