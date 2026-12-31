#!/usr/bin/env node
/**
 * Round 18 gate (31 Dec 2026): external-review items at 320, 390, 768, 1280
 * and 1920 px, light and dark.
 *
 *  - overflow / header / secondary-text / disclosure / method / operator /
 *    guide checks: scripts/round18-audits.mjs on every route;
 *  - first visit consent banner: compact, equal buttons, 44 px targets;
 *  - no analytics request before a choice, none after «Afvis alle», GA and
 *    Vercel Analytics only after «Accepter alle»;
 *  - TCF CMP (AdSense) present: own banner steps aside, consent follows the
 *    CMP purposes;
 *  - /favicon.ico and the icon links return 200.
 *
 * Usage: node scripts/check-visual-r18.mjs [baseUrl]   (default http://127.0.0.1:3100)
 *        SHOTS_DIR=/tmp/shots saves PNG screenshots.
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { ROUND18_AUDIT } from "./round18-audits.mjs";

const BASE = process.argv[2] ?? process.env.VISUAL_BASE ?? "http://127.0.0.1:3100";
const WIDTHS = (process.env.VISUAL_WIDTHS ?? "320,390,768,1280,1920").split(",").map(Number);
const ROUTES = [
  "/", "/butikker", "/butikker/netto", "/butikker/hugcare", "/butikker/power",
  "/butikker/house-lab", "/butikker/soundliving",
  "/tilbud/headset", "/tilbud/mobiltelefoner",
  "/ugens-tilbud", "/rabatkoder", "/guides", "/guides/fortrydelsesret-og-retur",
  "/guides/elektroniktilbud-tjekliste", "/guides/indeklima-om-vinteren-paa-budget",
  "/contact.html", "/privacy", "/vilkaar.html", "/cookies.html", "/about.html",
  "/saadan-vaelger-vi-tilbud.html", "/annoncering", "/redaktion", "/vip",
];
const shotsDir = process.env.SHOTS_DIR ?? null;
if (shotsDir) mkdirSync(shotsDir, { recursive: true });

const ANALYTICS_HOSTS = ["googletagmanager.com", "clarity.ms", "_vercel/insights", "pagead2.googlesyndication.com"];
const isAnalytics = (url) => ANALYTICS_HOSTS.some((h) => url.includes(h));
const problems = [];
const checked = { consent: false, tcf: false, favicon: false };

const seedConsent = () =>
  localStorage.setItem("tilbudjagt_consent", JSON.stringify({ v: 1, analytics: false, marketing: false, ts: new Date().toISOString() }));

const browser = await chromium.launch();
const heightFor = (w) => (w <= 390 ? 844 : w <= 768 ? 1024 : 900);

// 1) Page audits at every width, light and dark.
for (const scheme of ["light", "dark"]) {
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: heightFor(width) }, colorScheme: scheme });
    await context.addInitScript(seedConsent);
    const page = await context.newPage();
    for (const route of ROUTES) {
      const res = await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
      await page.waitForTimeout(250);
      if (!res || !res.ok()) { problems.push(`${scheme} ${width} ${route}: HTTP ${res?.status()}`); continue; }
      const found = await page.evaluate(ROUND18_AUDIT, route);
      for (const f of found) problems.push(`${scheme} ${width}px ${route}: ${f}`);
      if (shotsDir) await page.screenshot({ path: `${shotsDir}/${scheme}_${width}${route.replace(/[\/.]/g, "_")}.png`, fullPage: true });
    }
    await context.close();
  }
}

// 2) First-visit consent flow on phones and tablet.
for (const width of [320, 390, 768]) {
  for (const choice of ["reject", "accept", "stay"]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, colorScheme: "light" });
    const requests = [];
    context.on("request", (r) => { if (isAnalytics(r.url())) requests.push(r.url()); });
    const page = await context.newPage();
    await page.goto(BASE + "/", { waitUntil: "load" });
    await page.waitForTimeout(1200);
    const before = requests.length;
    const info = await page.evaluate(() => {
      const d = document.querySelector(".tj-consent");
      if (!d) return null;
      const r = d.getBoundingClientRect();
      const btn = (t) => [...d.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
      const sizes = ["Accepter alle", "Afvis alle", "Indstillinger"].map((t) => {
        const b = btn(t);
        if (!b) return `${t}: missing`;
        const br = b.getBoundingClientRect();
        return br.height >= 44 && br.width >= 44 ? null : `${t}: ${Math.round(br.width)}×${Math.round(br.height)}`;
      }).filter(Boolean);
      return { h: Math.round(r.height), pct: Math.round((r.height / innerHeight) * 100), bottom: Math.round(innerHeight - r.bottom), sizes };
    });
    if (!info) problems.push(`consent ${width} first visit: banner missing`);
    else {
      if (info.h > 200 || info.pct > 30) problems.push(`consent ${width}: banner too large (${info.h}px, ${info.pct}%)`);
      if (Math.abs(info.bottom) > 20) problems.push(`consent ${width}: not a bottom bar (bottom gap ${info.bottom})`);
      for (const s of info.sizes) problems.push(`consent ${width}: target ${s}`);
    }
    if (before > 0) problems.push(`consent ${width}: ${before} analytics request(s) before any choice: ${requests[0]}`);
    if (choice === "reject" || choice === "accept") {
      const label = choice === "reject" ? "Afvis alle" : "Accepter alle";
      await page.evaluate((t) => [...document.querySelectorAll(".tj-consent button")].find((b) => b.textContent.trim() === t).click(), label);
      await page.waitForTimeout(2500);
    }
    const cookie = (await context.cookies()).find((c) => c.name === "tj_consent")?.value ?? "";
    if (choice === "reject") {
      if (requests.length) problems.push(`consent ${width}: analytics loaded after «Afvis alle»: ${requests[0]}`);
      if (cookie !== "a0m0") problems.push(`consent ${width}: cookie after reject = ${cookie || "none"}`);
    } else if (choice === "accept") {
      if (!cookie.startsWith("a1m1")) problems.push(`consent ${width}: cookie after accept = ${cookie || "none"}`);
      const loaded = await page.evaluate(() => ({
        ga: Boolean(document.querySelector('script[data-tj-ga="1"]')),
        clarity: Boolean(document.querySelector('script[data-tj-clarity="1"]')),
        insights: performance.getEntriesByType("resource").some((r) => r.name.includes("/_vercel/insights")),
      }));
      if (!loaded.ga || !loaded.clarity) problems.push(`consent ${width}: GA/Clarity not loaded after accept (${JSON.stringify(loaded)})`);
      if (!loaded.insights) problems.push(`consent ${width}: Vercel Analytics not loaded after accept`);
    }
    checked.consent = true;
    await context.close();
  }
}

// 3) TCF CMP present (Google-certified CMP from AdSense): own banner steps
//    aside; consent and analytics follow the CMP purposes.
for (const granted of [true, false]) {
  for (const route of ["/", "/about.html"]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: "light" });
    const requests = [];
    context.on("request", (r) => { if (isAnalytics(r.url())) requests.push(r.url()); });
    await context.addInitScript((granted) => {
      const tcData = () => ({
        gdprApplies: true,
        tcString: "CPTEST",
        eventStatus: "tcloaded",
        purpose: { consents: { 1: granted, 2: granted, 3: granted, 4: granted } },
      });
      window.__tcfapi = (cmd, version, cb) => {
        if (cmd === "addEventListener") setTimeout(() => cb(tcData(), true), 50);
        else cb(tcData(), true);
      };
    }, granted);
    const page = await context.newPage();
    await page.goto(BASE + route, { waitUntil: "load" });
    await page.waitForTimeout(2500);
    const banner = await page.evaluate(() => Boolean(document.querySelector(".tj-consent")));
    if (banner) problems.push(`tcf ${granted ? "granted" : "denied"} ${route}: first-party banner still shown next to the CMP`);
    const ga = await page.evaluate(() => Boolean(document.querySelector('script[data-tj-ga="1"]')));
    // Static pages carry no analytics by design; the Next.js route must load GA after Purpose 1 consent.
    if (granted && route === "/" && !ga) problems.push(`tcf granted ${route}: GA not loaded with Purpose 1 consent`);
    if (!granted && (ga || requests.length)) problems.push(`tcf denied ${route}: analytics loaded without consent (${requests[0] ?? "script"})`);
    checked.tcf = true;
    await context.close();
  }
}

// 4) favicon.
{
  const res = await fetch(`${BASE}/favicon.ico`);
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !/image\//.test(type)) problems.push(`/favicon.ico: HTTP ${res.status} ${type}`);
  else checked.favicon = true;
  const page = await (await browser.newContext()).newPage();
  await page.goto(BASE + "/", { waitUntil: "load" });
  const icons = await page.evaluate(() =>
    [...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')].map((l) => l.getAttribute("href")),
  );
  if (!icons.some((h) => h && /favicon\.ico|icon\.(png|ico|svg)$/.test(h))) problems.push(`no favicon link in HTML (${icons.join(", ")})`);
  for (const href of icons) {
    const r = await fetch(new URL(href, BASE + "/").href);
    if (!r.ok) problems.push(`icon link ${href}: HTTP ${r.status}`);
  }
}

await browser.close();

if (!checked.consent || !checked.tcf || !checked.favicon) problems.push("gate did not complete all checks");
if (problems.length) {
  console.error(`FAIL: round-18 gate found ${problems.length} problem(s):`);
  const shown = problems.length > 400 ? [...problems.slice(0, 340), `… ${problems.length - 400} more page-audit problem(s)`, ...problems.slice(-60)] : problems;
  for (const p of shown) console.error(" - " + p);
  process.exit(1);
}
console.log(`ROUND 18 GATE OK: ${WIDTHS.join("/")} px light+dark, ${ROUTES.length} routes, consent flows (no analytics before choice), TCF CMP deferral, favicon`);
