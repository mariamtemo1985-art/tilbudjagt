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
 * Round 19 (31 Dec 2026, second review):
 *  - no marketing consent: every affiliate link is a direct store link
 *    (no partner-ads.com / awin1.com / Adtraction host, no blocked link,
 *    «Direkte link» instead of «Reklamelink»); clicking one sends zero
 *    requests to the networks; after «Accepter alle» the network links and
 *    «Reklamelink» labels are back;
 *  - tj_consent cookie carries Secure on HTTPS (live domain, or a local
 *    HTTPS proxy in front of the test server).
 *
 * Round 20 (31 Dec 2026, live visual check):
 *  - static pages: <h1> and «Senest opdateret» sit inside the centred
 *    content column (same left edge as the cards) at every width;
 *  - deal / weekly / store cards: the disclosure label (gated «Direkte
 *    link») never overlaps the -NN % badge, the product image never covers
 *    the store name, no store name is clipped, and no label is covered.
 *
 * Usage: node scripts/check-visual-r18.mjs [baseUrl]   (default http://127.0.0.1:3100)
 *        SHOTS_DIR=/tmp/shots saves PNG screenshots.
 */
import { mkdirSync, readFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { spawnSync } from "node:child_process";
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
const checked = { consent: false, tcf: false, favicon: false, affiliate: false, secure: false };

// Round 19: the page audits run as a visitor who accepted marketing cookies,
// so the R18 «Reklamelink» disclosure is checked in its normal state; the
// gated state (no consent -> direct links) is proven in section 5.
const seedConsent = () =>
  localStorage.setItem("tilbudjagt_consent", JSON.stringify({ v: 1, analytics: false, marketing: true, ts: new Date().toISOString() }));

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
      // Vercel Web Analytics: on the live domain Vercel defines its own window.va stub and
      // the script does not load; the live check then relies on GA + Clarity, local/CI checks all three.
      if (!loaded.insights && /^https?:\/\/(127\.0\.0\.1|localhost)/.test(BASE)) problems.push(`consent ${width}: Vercel Analytics not loaded after accept`);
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

// 5) Round 19: affiliate links without marketing consent (fresh context).
const AFF_ROUTES = ["/", "/butikker", "/butikker/hugcare", "/butikker/house-lab", "/butikker/vinkoleskabet", "/butikker/dyson", "/rabatkoder", "/ugens-tilbud", "/guides/indeklima-om-vinteren-paa-budget"];
const isNetworkHost = (h, path = "/") => /(^|\.)(partner-ads\.com|awin1\.com|adtraction\.com)$/i.test(h) || (/^\/t\/t$/.test(path) && /^[a-z]{2,3}\.[^.]+\./i.test(h));
const AFF_AUDIT = () => {
  const host = (u) => { try { return new URL(u, location.href).hostname; } catch { return ""; } };
  const net = (u) => { try { const x = new URL(u, location.href); return /(^|\.)(partner-ads\.com|awin1\.com|adtraction\.com)$/i.test(x.hostname) || (/^\/t\/t$/.test(x.pathname) && /^[a-z]{2,3}\.[^.]+\./i.test(x.hostname)); } catch { return false; } };
  const aff = [...document.querySelectorAll('a[data-affiliate="1"], a[rel~="sponsored"]')];
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || el.closest(".sr-only, [hidden]")) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const a0 = aff.find((x) => x.dataset.tjDirect === "1");
  return {
    aff: aff.length,
    networkHref: aff.filter((a) => net(a.getAttribute("href") || "")).map((a) => a.href),
    blocked: aff.filter((a) => a.dataset.tjBlocked === "1" || !a.getAttribute("href")).map((a) => a.textContent.trim().slice(0, 40)),
    visibleReklamelink: [...document.querySelectorAll(".tj-reklamelink")].filter(visible).length,
    visibleDirect: [...document.querySelectorAll(".tj-direct-label")].filter(visible).length,
    directHosts: [...new Set(aff.filter((a) => a.dataset.tjDirect === "1").map((a) => host(a.getAttribute("href"))))],
    firstDirect: a0 ? { href: a0.getAttribute("href"), host: host(a0.getAttribute("href")), rel: a0.getAttribute("rel"), text: a0.innerText.replace(/\s+/g, " ").trim().slice(0, 60) } : null,
  };
};
for (const width of [390, 1280]) {
  for (const route of AFF_ROUTES) {
    const context = await browser.newContext({ viewport: { width, height: heightFor(width) }, colorScheme: "light" });
    const externalHosts = [];
    await context.route("**/*", (r) => {
      const u = r.request().url();
      if (u.startsWith(BASE)) return r.continue();
      try { const x = new URL(u); externalHosts.push([x.hostname, x.pathname]); } catch { externalHosts.push([u, "/"]); }
      return r.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 120)));
    const tag = `r19 affiliate ${width}px ${route}`;
    await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(1200);
    // Gating starts after React hydration and the map may load later on the
    // live site: wait until every affiliate link is gated and resolved.
    const gatedInTime = await page.waitForFunction(() => [...document.querySelectorAll('a[data-affiliate="1"], a[rel~="sponsored"]')].every((a) => a.dataset.tjGated === "1" && a.dataset.tjPending !== "1"), null, { timeout: 12000 }).then(() => true).catch(() => false);
    if (!gatedInTime) problems.push(`${tag}: affiliate links not gated within 12 s (hydration/map too slow or guard missing)`);
    await page.waitForTimeout(150);
    const gated = await page.evaluate(AFF_AUDIT);
    if (gated.aff === 0) problems.push(`${tag}: no affiliate link found (gate not applicable)`);
    if (gated.networkHref.length) problems.push(`${tag}: ${gated.networkHref.length} affiliate href(s) still on a network host without consent (${gated.networkHref[0]})`);
    if (gated.blocked.length) problems.push(`${tag}: ${gated.blocked.length} gated link(s) without a direct URL (${gated.blocked[0]})`);
    if (gated.visibleReklamelink) problems.push(`${tag}: ${gated.visibleReklamelink} visible «Reklamelink» label(s) before consent`);
    if (gated.directHosts.length && !gated.visibleDirect) problems.push(`${tag}: «Direkte link» label not visible on the gated links`);
    if (gated.directHosts.some((h) => !h)) problems.push(`${tag}: gated link with an invalid direct URL`);
    if (gated.firstDirect && /sponsored/.test(gated.firstDirect.rel || "")) problems.push(`${tag}: gated direct link keeps rel=sponsored (${gated.firstDirect.rel})`);
    if (errors.length) problems.push(`${tag}: page error ${errors[0]}`);
    // Click the first gated link: only the store host may be requested.
    if (gated.firstDirect) {
      externalHosts.length = 0;
      const before = page.url();
      const [popup] = await Promise.all([
        page.waitForEvent("popup", { timeout: 3000 }).catch(() => null),
        page.evaluate(() => document.querySelector("a[data-tj-direct='1']").click()),
      ]);
      await page.waitForTimeout(700);
      const pairs = [...externalHosts];
      if (popup) { try { const x = new URL(popup.url()); pairs.push([x.hostname, x.pathname]); } catch { /* aborted */ } await popup.close().catch(() => {}); }
      if (page.url() !== before) { try { const x = new URL(page.url()); pairs.push([x.hostname, x.pathname]); } catch { /* aborted */ } }
      const touched = [...new Set(pairs.map(([h]) => h))].filter(Boolean);
      const toNetwork = pairs.filter(([h, p]) => isNetworkHost(h, p)).map(([h]) => h);
      if (toNetwork.length) problems.push(`${tag}: click without consent reached ${toNetwork[0]}`);
      else if (gated.firstDirect.host && !touched.includes(gated.firstDirect.host)) problems.push(`${tag}: click did not open the direct store link (${touched.join(", ") || "no request"})`);
    }
    else if (gated.networkHref.length) {
      // Guard missing/gutted: a real click must still be proven not to track.
      externalHosts.length = 0;
      const [popup] = await Promise.all([
        page.waitForEvent("popup", { timeout: 3000 }).catch(() => null),
        page.evaluate(() => document.querySelector('a[data-affiliate="1"]').click()),
      ]);
      await page.waitForTimeout(700);
      const pairs = [...externalHosts];
      if (popup) { try { const x = new URL(popup.url()); pairs.push([x.hostname, x.pathname]); } catch { /* aborted */ } await popup.close().catch(() => {}); }
      const toNetwork = pairs.filter(([h, p]) => isNetworkHost(h, p)).map(([h]) => h);
      if (toNetwork.length) problems.push(`${tag}: click without consent reached ${toNetwork[0]}`);
    }
    // Accept all: network links and «Reklamelink» come back.
    await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 }).catch(() => {});
    await page.waitForTimeout(400);
    const accepted = await page.evaluate(() => {
      const b = [...document.querySelectorAll(".tj-consent button")].find((x) => x.textContent.trim() === "Accepter alle");
      if (b) b.click();
      return Boolean(b);
    });
    if (!accepted) problems.push(`${tag}: «Accepter alle» button missing on first visit`);
    await page.waitForTimeout(800);
    if (accepted) {
      const restored = await page.evaluate(() => [...document.querySelectorAll('a[data-affiliate="1"]')].map((a) => a.getAttribute("href") || ""));
      const notBack = restored.filter((u) => { try { const x = new URL(u, BASE); return !(/(^|\.)(partner-ads\.com|awin1\.com|adtraction\.com)$/i.test(x.hostname) || (/^\/t\/t$/.test(x.pathname) && /^[a-z]{2,3}\.[^.]+\./i.test(x.hostname))); } catch { return true; } });
      if (!restored.length || notBack.length) problems.push(`${tag}: after «Accepter alle» ${notBack.length}/${restored.length} affiliate link(s) not back on the network URL (${notBack[0] ?? ""})`);
      const after = await page.evaluate(AFF_AUDIT);
      if (after.visibleReklamelink === 0 && gated.visibleDirect > 0) problems.push(`${tag}: after «Accepter alle» the «Reklamelink» label did not come back`);
      const cookie = (await context.cookies()).find((c) => c.name === "tj_consent");
      if (!cookie || !cookie.value.startsWith("a1m1")) problems.push(`${tag}: cookie after accept = ${cookie?.value ?? "none"}`);
    }
    checked.affiliate = true;
    await context.close();
  }
}

// 7) Round 20: title/date in the content column; card layout without overlap.
// A visitor who answered the cookie banner (analytics only) — no marketing
// consent, so every label is the gated «Direkte link» — and no banner on top.
const R20_STATIC = ["/about.html", "/contact.html", "/privacy", "/cookies.html", "/vilkaar.html", "/saadan-vaelger-vi-tilbud.html"];
const R20_CARDS = ["/", "/ugens-tilbud", "/butikker"];
const seedAnalyticsOnly = () =>
  localStorage.setItem("tilbudjagt_consent", JSON.stringify({ v: 1, analytics: true, marketing: false, ts: new Date().toISOString() }));
const R20_AUDIT = async () => {
  const issues = [];
  const R = (e) => e && e.getBoundingClientRect();
  const ov = (a, c) => a && c && a.width > 0 && c.width > 0 && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1;
  const inView = (r) => r && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  if (document.body.classList.contains("site-static")) {
    const m = document.querySelector("main.wrap") || document.querySelector("main");
    const h = document.querySelector("h1");
    const t = document.querySelector(".tj-legal-updated");
    const card = m && (m.querySelector(".card") || m);
    const mr = R(m), cr = R(card);
    if (!h) issues.push("no <h1>");
    else {
      if (!m.contains(h)) issues.push("<h1> outside <main class=\"wrap\">");
      else if (cr && Math.abs(R(h).left - cr.left) > 1) issues.push(`<h1> left ${Math.round(R(h).left)} ≠ content ${Math.round(cr.left)}`);
      if (h.scrollWidth > h.clientWidth + 1) issues.push("<h1> clipped");
    }
    if (t) {
      if (!m.contains(t)) issues.push("«Senest opdateret» outside <main class=\"wrap\">");
      else if (cr && Math.abs(R(t).left - cr.left) > 1) issues.push(`date left ${Math.round(R(t).left)} ≠ content ${Math.round(cr.left)}`);
    }
    if (mr && (mr.left < 0 || mr.right > innerWidth + 1)) issues.push("<main> outside the viewport");
    return { cards: 0, issues };
  }
  const cards = [...document.querySelectorAll(".deal-card, .home-weekly-card, .store-card")];
  let labelled = 0, expected = 0;
  for (const card of cards) {
    card.scrollIntoView({ block: "center" });
    await new Promise((r) => setTimeout(r, 25));
    const box = R(card);
    const image = card.querySelector(".deal-image, .home-weekly-image, .store-card-main");
    const label = image && image.querySelector(".tj-reklamelink, .tj-direct-label");
    const badge = card.querySelector(".deal-badge, .home-weekly-badge");
    const name = card.querySelector(".deal-store, .home-weekly-store, .store-card-body strong");
    const storeCard = card.classList.contains("store-card");
    const nm = (name && (name.textContent || "").trim().slice(0, 24)) || "?";
    const ir = R(image), lr = R(label), br = R(badge), nr = R(name);
    const imgr = image && R(image.querySelector("img"));
    // Non-affiliate (directory) stores carry no affiliate link, so no label;
    // home weekly cards carry their visible label in the CTA below the picture.
    const isAffiliate = Boolean(card.querySelector('a[data-affiliate="1"], a[rel~="sponsored"]'));
    if (isAffiliate && !card.classList.contains("home-weekly-card")) expected++;
    if (!label) {
      if (isAffiliate && !card.classList.contains("home-weekly-card")) issues.push(`${nm}: no disclosure label in the picture area`);
      continue;
    }
    labelled++;
    if (getComputedStyle(label).visibility === "hidden" || lr.width === 0 || lr.height === 0) issues.push(`${nm}: disclosure label not visible`);
    if (badge && ov(lr, br)) issues.push(`${nm}: badge overlaps the label`);
    if (imgr && ir && imgr.bottom > ir.bottom + 1) issues.push(`${nm}: picture overflows its box by ${Math.round(imgr.bottom - ir.bottom)} px`);
    if (!storeCard && ov(ir, nr)) issues.push(`${nm}: picture overlaps the store name`);
    if (ov(lr, nr)) issues.push(`${nm}: label overlaps the store name`);
    if (name) {
      if (name.scrollWidth > name.clientWidth + 1) issues.push(`${nm}: store name clipped (${name.scrollWidth} > ${name.clientWidth})`);
      if (box && (nr.left < box.left - 1 || nr.right > box.right + 1)) issues.push(`${nm}: store name outside its card`);
    }
    if (inView(lr)) {
      const el = document.elementFromPoint((lr.left + lr.right) / 2, (lr.top + lr.bottom) / 2);
      if (el && !label.contains(el)) issues.push(`${nm}: label covered by «${(el.className || el.tagName).toString().slice(0, 30)}»`);
    }
  }
  return { cards: cards.length, labelled, expected, issues };
};
for (const scheme of ["light", "dark"]) {
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: heightFor(width) }, colorScheme: scheme });
    await context.addInitScript(seedAnalyticsOnly);
    const page = await context.newPage();
    for (const route of [...R20_STATIC, ...R20_CARDS]) {
      const res = await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
      const tag = `r20 ${scheme} ${width}px ${route}`;
      if (!res || !res.ok()) { problems.push(`${tag}: HTTP ${res?.status()}`); continue; }
      await page.waitForTimeout(300);
      if (R20_CARDS.includes(route)) {
        const gatedInTime = await page.waitForFunction(() => [...document.querySelectorAll('a[data-affiliate="1"], a[rel~="sponsored"]')].every((a) => a.dataset.tjGated === "1"), null, { timeout: 12000 }).then(() => true).catch(() => false);
        if (!gatedInTime) problems.push(`${tag}: affiliate links not gated within 12 s`);
      }
      const r = await page.evaluate(R20_AUDIT);
      if (R20_CARDS.includes(route) && r.cards === 0) problems.push(`${tag}: no cards found`);
      if (R20_CARDS.includes(route) && r.cards > 0 && r.labelled !== r.expected) problems.push(`${tag}: ${r.expected - r.labelled} affiliate card(s) without a disclosure label`);
      for (const i of r.issues.slice(0, 8)) problems.push(`${tag}: ${i}`);
      checked.r20 = (checked.r20 ?? 0) + 1;
    }
    await context.close();
  }
}

// 6) Round 19: tj_consent must be Secure on HTTPS (live domain or local proxy).
async function secureCookieCheck(httpsBase) {
  for (const [route, label] of [["/", "Next.js banner"], ["/cookies.html", "static banner"]]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ignoreHTTPSErrors: true });
    await context.route("**/*", (r) => (r.request().url().startsWith(httpsBase) ? r.continue() : r.abort()));
    const page = await context.newPage();
    await page.goto(httpsBase + route, { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(500);
    await page.evaluate(() => [...document.querySelectorAll(".tj-consent button")].find((x) => x.textContent.trim() === "Accepter alle")?.click());
    await page.waitForTimeout(500);
    const cookie = (await context.cookies()).find((c) => c.name === "tj_consent");
    if (!cookie || !cookie.value.startsWith("a1m1")) problems.push(`r19 secure ${label} ${route}: cookie after accept = ${cookie?.value ?? "none"}`);
    else if (cookie.secure !== true) problems.push(`r19 secure ${label} ${route}: tj_consent without Secure on HTTPS`);
    else checked.secure = true;
    await context.close();
  }
}
if (new URL(BASE).protocol === "https:") {
  await secureCookieCheck(BASE);
} else {
  const dir = "/tmp/r19-https";
  mkdirSync(dir, { recursive: true });
  const gen = spawnSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=127.0.0.1",
    "-keyout", `${dir}/key.pem`, "-out", `${dir}/cert.pem`], { encoding: "utf8" });
  if (gen.status !== 0) problems.push(`r19 secure: openssl cert generation failed (${String(gen.stderr).slice(0, 120)})`);
  else {
    const target = new URL(BASE);
    const proxy = https.createServer({ key: readFileSync(`${dir}/key.pem`), cert: readFileSync(`${dir}/cert.pem`) }, (req, res) => {
      const up = http.request({ hostname: target.hostname, port: target.port, path: req.url, method: req.method,
        headers: { ...req.headers, host: target.host, "x-forwarded-proto": "https" } }, (r) => {
        res.writeHead(r.statusCode ?? 502, r.headers);
        r.pipe(res);
      });
      up.on("error", () => { res.statusCode = 502; res.end(); });
      req.pipe(up);
    });
    await new Promise((ok) => proxy.listen(3143, "127.0.0.1", ok));
    try { await secureCookieCheck("https://127.0.0.1:3143"); } finally { proxy.close(); }
  }
}

await browser.close();

if (!checked.consent || !checked.tcf || !checked.favicon || !checked.affiliate || !checked.secure || !checked.r20) problems.push(`gate did not complete all checks (${JSON.stringify(checked)})`);
if (problems.length) {
  console.error(`FAIL: round-18 gate found ${problems.length} problem(s):`);
  const shown = problems.length > 400 ? [...problems.slice(0, 340), `… ${problems.length - 400} more page-audit problem(s)`, ...problems.slice(-60)] : problems;
  for (const p of shown) console.error(" - " + p);
  process.exit(1);
}
console.log(`ROUND 18 GATE OK: ${WIDTHS.join("/")} px light+dark, ${ROUTES.length} routes, consent flows (no analytics before choice), TCF CMP deferral, favicon`);
console.log(`ROUND 19 CHECKS OK: affiliate links direct without marketing consent at 390/1280 px (${AFF_ROUTES.length} routes, click reaches no network), restored after accept; tj_consent Secure on HTTPS`);
console.log(`ROUND 20 CHECKS OK: title + date inside the content column on ${R20_STATIC.length} static pages; ${R20_CARDS.join(", ")} cards at ${WIDTHS.join("/")} px light+dark — no badge over the «Direkte link» label, no picture over a store name, no clipped store name (${checked.r20} page checks)`);
