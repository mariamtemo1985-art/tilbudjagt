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

// 8) Round 21 (1 Jan 2027, whole-site audit): every rule below failed once
//    with the defect named; it fails again if the defect comes back.
//    8a consent dialog: first visit + «Indstillinger» (and the footer
//       «Cookieindstillinger») in light and dark — title, text, policy link
//       and all three buttons ≥ 4.5:1, «Cookiepolitik» visible and outside
//       the clamped paragraph, Accepter alle / Afvis alle / Gem valg all shown;
//    8b «Direkte link» before consent comes with exactly one visible note
//       that explains it and names «Reklamelink»; no static «Reklamelink:»
//       text next to gated links; note removed after «Accepter alle»;
//    8c footer year on every static page = current Copenhagen year (© 2026 vs
//       © 2027), and only one update date per static page (/about.html);
//    8d store pages: Danish long dates only, no store CVR or phone;
//    8e every coupon card shows a visible store name (<h3>).
const R21_YEAR = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Copenhagen", year: "numeric" }).format(new Date());
const R21_STATIC = ["/about.html", "/contact.html", "/privacy", "/cookies.html", "/vilkaar.html", "/saadan-vaelger-vi-tilbud.html"];
const R21_DIALOG_ROUTES = ["/", "/rabatkoder", "/butikker/soundliving", "/about.html", "/cookies.html"];
const R21_NOTE_ROUTES = ["/", "/rabatkoder", "/ugens-tilbud", "/butikker/soundliving", "/guides/indeklima-om-vinteren-paa-budget"];
const R21_DIALOG_AUDIT = async () => {
  const parse = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || "");
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const bgOf = (el) => {
    let cur = el, acc = null;
    while (cur) {
      const c = parse(getComputedStyle(cur).backgroundColor);
      if (c && c.a > 0) {
        if (c.a >= 0.999) return acc ? over(acc, c) : c;
        acc = acc ? over(acc, c) : c;
      }
      cur = cur.parentElement;
    }
    return acc || parse(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
  };
  const ratio = (el) => {
    const fg = parse(getComputedStyle(el).color);
    if (!fg) return 0;
    const bg = bgOf(el);
    const f = fg.a >= 1 ? fg : over(fg, bg);
    const l1 = lum(f), l2 = lum(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const visible = (el) => {
    if (!el) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const labelOf = (el) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 28);
  const issues = [];
  const dialog = () => document.querySelector(".tj-consent");
  let d = dialog();
  if (!d) return { issues: ["first-visit banner missing"], stage: "first" };
  for (const [what, el] of [["banner title", d.querySelector(".tj-consent-title")], ["banner body", d.querySelector(".tj-consent-body")], ["banner button", [...d.querySelectorAll("button")].find((b) => b.textContent.trim() === "Accepter alle")]]) {
    if (!el) { issues.push(`${what} missing`); continue; }
    const r = ratio(el);
    if (r < 4.5) issues.push(`${what} contrast ${r.toFixed(2)}:1 < 4.5`);
  }
  const settings = [...d.querySelectorAll("button")].find((b) => b.textContent.trim() === "Indstillinger");
  if (!settings) return { issues: [...issues, "«Indstillinger» missing"], stage: "first" };
  settings.click();
  await new Promise((r) => setTimeout(r, 120));
  d = dialog();
  if (!d || !d.querySelector(".tj-consent-options")) return { issues: [...issues, "settings view did not open"], stage: "settings" };
  const btn = (t) => [...d.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
  let buttons = 0;
  for (const t of ["Accepter alle", "Afvis alle", "Gem valg"]) {
    const b = btn(t);
    if (!b || !visible(b)) { issues.push(`settings view: «${t}» missing`); continue; }
    buttons++;
    const br = b.getBoundingClientRect();
    if (br.height < 44) issues.push(`«${t}» target ${Math.round(br.height)} px < 44`);
    const r = ratio(b);
    if (r < 4.5) issues.push(`button «${t}» contrast ${r.toFixed(2)}:1 < 4.5`);
  }
  const link = d.querySelector(".tj-consent-link");
  if (!link) issues.push("«Cookiepolitik» link missing");
  else {
    const more = link.closest("p") || link;
    const clamp = getComputedStyle(more).webkitLineClamp || getComputedStyle(more).lineClamp;
    if (clamp === "2") issues.push("«Cookiepolitik» sits in the line-clamped paragraph");
    const lr = link.getBoundingClientRect(), dr = d.getBoundingClientRect();
    if (!visible(link)) issues.push("«Cookiepolitik» not visible");
    else {
      if (lr.bottom > dr.bottom + 1 || lr.top < dr.top - 1 || lr.right > innerWidth + 1 || lr.left < -1) issues.push("«Cookiepolitik» outside the dialog or the screen");
      link.scrollIntoView({ block: "center" });
      const el = document.elementFromPoint((lr.left + lr.right) / 2, (lr.top + lr.bottom) / 2);
      if (el && !link.contains(el) && el !== link) issues.push(`«Cookiepolitik» covered by «${labelOf(el)}»`);
    }
    const r = ratio(link);
    if (r < 4.5) issues.push(`«Cookiepolitik» contrast ${r.toFixed(2)}:1 < 4.5`);
  }
  for (const [what, el] of [["title", d.querySelector(".tj-consent-title")], ["body", d.querySelector(".tj-consent-body")], ["option text", d.querySelector(".tj-consent-row strong")], ["option note", d.querySelector(".tj-consent-row p")], ["close", d.querySelector(".tj-consent-close")]]) {
    if (!el) { issues.push(`${what} missing`); continue; }
    const r = ratio(el);
    if (r < 4.5) issues.push(`${what} contrast ${r.toFixed(2)}:1 < 4.5`);
  }
  const bg = getComputedStyle(d).backgroundColor;
  const ink = getComputedStyle(d).color;
  return { issues, buttons, bg, ink, stage: "settings" };
};
const R21_NOTE_AUDIT = () => {
  const parse = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || "");
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const bgOf = (el) => {
    let cur = el, acc = null;
    while (cur) {
      const c = parse(getComputedStyle(cur).backgroundColor);
      if (c && c.a > 0) {
        if (c.a >= 0.999) return acc ? over(acc, c) : c;
        acc = acc ? over(acc, c) : c;
      }
      cur = cur.parentElement;
    }
    return acc || parse(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
  };
  const ratio = (el) => {
    const fg = parse(getComputedStyle(el).color);
    if (!fg) return 0;
    const bg = bgOf(el);
    const f = fg.a >= 1 ? fg : over(fg, bg);
    const l1 = lum(f), l2 = lum(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const visible = (el) => {
    if (!el) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const labelOf = (el) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 28);
  const issues = [];
  const notes = [...document.querySelectorAll("[data-tj-direct-note]")];
  const vis = (sel) => [...document.querySelectorAll(sel)].filter(visible).length;
  if (notes.length !== 1) issues.push(`${notes.length} «Direkte link» explanation notes (expected exactly 1)`);
  if (notes.length === 1) {
    const n = notes[0];
    if (!visible(n)) issues.push("explanation note not visible");
    const t = n.textContent || "";
    if (!t.includes("Direkte link") || !t.includes("Reklamelink")) issues.push("note does not name both «Direkte link» and «Reklamelink»");
    if (!/cookieindstilling/i.test(t)) issues.push("note does not point to the cookie settings");
    const r = ratio(n);
    if (r < 4.5) issues.push(`note contrast ${r.toFixed(2)}:1 < 4.5`);
    const box = n.getBoundingClientRect();
    if (box.right > innerWidth + 1 || box.left < -1) issues.push("note outside the viewport");
    n.scrollIntoView({ block: "center" });
    const el = document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2);
    if (el && !n.contains(el) && el !== n) issues.push(`note covered by «${labelOf(el)}»`);
  }
  const direct = vis(".tj-direct-label");
  const reklame = vis(".tj-reklamelink");
  if (direct === 0) issues.push("no visible «Direkte link» label before consent");
  if (reklame > 0) issues.push(`${reklame} visible «Reklamelink» label(s) before consent`);
  const text = document.body.innerText;
  const bad = text.match(/Reklamelinks?:[^\n]{0,40}/);
  if (bad) issues.push(`static text «${bad[0].slice(0, 50)}» next to gated links`);
  return { issues, direct, reklame };
};
const R21_STATIC_AUDIT = (year) => {
  const parse = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || "");
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const bgOf = (el) => {
    let cur = el, acc = null;
    while (cur) {
      const c = parse(getComputedStyle(cur).backgroundColor);
      if (c && c.a > 0) {
        if (c.a >= 0.999) return acc ? over(acc, c) : c;
        acc = acc ? over(acc, c) : c;
      }
      cur = cur.parentElement;
    }
    return acc || parse(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
  };
  const ratio = (el) => {
    const fg = parse(getComputedStyle(el).color);
    if (!fg) return 0;
    const bg = bgOf(el);
    const f = fg.a >= 1 ? fg : over(fg, bg);
    const l1 = lum(f), l2 = lum(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const visible = (el) => {
    if (!el) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const labelOf = (el) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 28);
  const issues = [];
  const m = document.body.innerText.match(/©\s*(\d{4})\s*TilbudJagt/);
  if (!m) issues.push("footer © year missing");
  else if (m[1] !== year) issues.push(`footer © ${m[1]} ≠ ${year}`);
  for (const s of document.querySelectorAll("[data-tj-year]")) if (s.textContent.trim() !== year) issues.push(`data-tj-year = ${s.textContent.trim()} ≠ ${year}`);
  const main = document.querySelector("main") || document.body;
  const dates = new Set();
  for (const mt of (main.innerText.match(/(\d{1,2})\.\s+([a-zæøå]+)\s+(\d{4})/gi) || [])) {
    const mm = /(\d{1,2})\.\s+([a-zæøå]+)\s+(\d{4})/i.exec(mt);
    dates.add(`${mm[2].toLowerCase()} ${mm[3]}`);
  }
  if (dates.size > 1) issues.push(`contradicting dates (${[...dates].join(" / ")})`);
  // R22: one visible update date per page, never repeated.
  const updateLines = (main.innerText.match(/(?:senest|sidst)\s+opdateret:?\s*\d{1,2}\.\s+[a-zæøå]+\s+\d{4}/gi) || []).length;
  if (updateLines > 1) issues.push(`update date shown ${updateLines} times`);
  if (location.pathname === "/about.html" && updateLines !== 1) issues.push(`about.html shows ${updateLines} update dates (expected 1)`);
  if (location.pathname === "/about.html" && dates.size && ![...dates].every((d) => d === "december 2026")) issues.push(`about.html dates ${[...dates].join(" / ")}`);
  return issues;
};
const R21_STORE_AUDIT = () => {
  const parse = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || "");
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const bgOf = (el) => {
    let cur = el, acc = null;
    while (cur) {
      const c = parse(getComputedStyle(cur).backgroundColor);
      if (c && c.a > 0) {
        if (c.a >= 0.999) return acc ? over(acc, c) : c;
        acc = acc ? over(acc, c) : c;
      }
      cur = cur.parentElement;
    }
    return acc || parse(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
  };
  const ratio = (el) => {
    const fg = parse(getComputedStyle(el).color);
    if (!fg) return 0;
    const bg = bgOf(el);
    const f = fg.a >= 1 ? fg : over(fg, bg);
    const l1 = lum(f), l2 = lum(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const visible = (el) => {
    if (!el) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const labelOf = (el) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 28);
  const issues = [];
  const main = document.querySelector("main") || document.body;
  const text = main.innerText;
  const num = text.match(/\b\d{1,2}\.\d{2}\.\d{4}\b/);
  if (num) issues.push(`numeric date «${num[0]}» on a store page (Danish long dates expected)`);
  if (/\+45[\s\d]/.test(text)) issues.push("phone number +45 on a store page");
  if (/\bCVR\b/.test(text)) issues.push("store CVR on a store page");
  const long = (text.match(/\d{1,2}\.\s+(januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december)\s+\d{4}/gi) || []);
  if (!long.length) issues.push("no dated store information found");
  const bad = text.match(/Reklamelinks?:[^\n]{0,40}/);
  if (bad) issues.push(`static text «${bad[0].slice(0, 50)}» on the store page`);
  return issues;
};
const R21_COUPON_AUDIT = async () => {
  const parse = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || "");
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] };
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const over = (top, bot) => ({ r: top.r * top.a + bot.r * (1 - top.a), g: top.g * top.a + bot.g * (1 - top.a), b: top.b * top.a + bot.b * (1 - top.a), a: 1 });
  const bgOf = (el) => {
    let cur = el, acc = null;
    while (cur) {
      const c = parse(getComputedStyle(cur).backgroundColor);
      if (c && c.a > 0) {
        if (c.a >= 0.999) return acc ? over(acc, c) : c;
        acc = acc ? over(acc, c) : c;
      }
      cur = cur.parentElement;
    }
    return acc || parse(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
  };
  const ratio = (el) => {
    const fg = parse(getComputedStyle(el).color);
    if (!fg) return 0;
    const bg = bgOf(el);
    const f = fg.a >= 1 ? fg : over(fg, bg);
    const l1 = lum(f), l2 = lum(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const visible = (el) => {
    if (!el) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const labelOf = (el) => (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 28);
  const issues = [];
  const cards = [...document.querySelectorAll(".coupon-card")];
  for (const card of cards) {
    card.scrollIntoView({ block: "center" });
    await new Promise((r) => setTimeout(r, 20));
    const h = card.querySelector("h3.coupon-store-name");
    const name = h ? h.textContent.trim() : "";
    if (!h) { issues.push("coupon card without <h3> store name"); continue; }
    if (!name) issues.push("coupon card with empty store name");
    if (!visible(h)) { issues.push(`${name || "?"}: store name not visible`); continue; }
    const hr = h.getBoundingClientRect(), cr = card.getBoundingClientRect();
    if (hr.right > cr.right + 1 || hr.left < cr.left - 1) issues.push(`${name}: store name outside its card`);
    if (h.scrollWidth > h.clientWidth + 1) issues.push(`${name}: store name clipped`);
    const el = document.elementFromPoint((hr.left + hr.right) / 2, (hr.top + hr.bottom) / 2);
    if (el && !h.contains(el) && el !== h) issues.push(`${name}: store name covered by «${(el.className || el.tagName).toString().slice(0, 30)}»`);
    const r = ratio(h);
    if (r < 4.5) issues.push(`${name}: store name contrast ${r.toFixed(2)}:1`);
  }
  return { cards: cards.length, issues };
};

// 8a) consent dialog, first visit → «Indstillinger»; also via the footer link.
for (const scheme of ["light", "dark"]) {
  for (const width of WIDTHS) {
    for (const route of R21_DIALOG_ROUTES) {
      const context = await browser.newContext({ viewport: { width, height: heightFor(width) }, colorScheme: scheme });
      const page = await context.newPage();
      const res = await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
      const tag = `r21 dialog ${scheme} ${width}px ${route}`;
      if (!res || !res.ok()) { problems.push(`${tag}: HTTP ${res?.status()}`); await context.close(); continue; }
      await page.waitForTimeout(900);
      const r = await page.evaluate(R21_DIALOG_AUDIT);
      if (r.stage !== "settings") problems.push(`${tag}: ${r.issues[0] ?? "settings view not reached"}`);
      for (const i of r.issues.slice(0, 8)) problems.push(`${tag}: ${i}`);
      if (r.buttons === 3) checked.r21Dialog = (checked.r21Dialog ?? 0) + 1;
      if (scheme === "dark" && width === 390 && shotsDir) await page.screenshot({ path: `${shotsDir}/r21_dialog_dark_390${route.replace(/[\/.]/g, "_")}.png` });
      await context.close();
    }
  }
}
// Footer «Cookieindstillinger» after a choice re-opens the same three-button view.
for (const route of ["/about.html", "/cookies.html", "/rabatkoder"]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: "dark" });
  await context.addInitScript(seedAnalyticsOnly);
  const page = await context.newPage();
  const tag = `r21 dialog reopen dark 390px ${route}`;
  await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(900);
  const clicked = await page.evaluate(() => {
    const b = document.querySelector("footer [data-open-consent]");
    if (!b) return false;
    b.scrollIntoView({ block: "center" });
    b.click();
    return true;
  });
  if (!clicked) problems.push(`${tag}: footer «Cookieindstillinger» missing`);
  await page.waitForTimeout(250);
  const r = await page.evaluate(R21_DIALOG_AUDIT);
  for (const i of r.issues.filter((x) => !/«Indstillinger»/.test(x)).slice(0, 8)) problems.push(`${tag}: ${i}`);
  if (r.buttons === 3) checked.r21Dialog = (checked.r21Dialog ?? 0) + 1;
  await context.close();
}

// 8b) «Direkte link» explanation note without consent; gone after accept.
for (const scheme of ["light", "dark"]) {
  for (const width of [390, 1280]) {
    for (const route of R21_NOTE_ROUTES) {
      const context = await browser.newContext({ viewport: { width, height: heightFor(width) }, colorScheme: scheme });
      const page = await context.newPage();
      const tag = `r21 note ${scheme} ${width}px ${route}`;
      await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
      await page.waitForTimeout(300);
      const gatedInTime = await page.waitForFunction(() => [...document.querySelectorAll('a[data-affiliate="1"], a[rel~="sponsored"]')].every((a) => a.dataset.tjGated === "1"), null, { timeout: 12000 }).then(() => true).catch(() => false);
      if (!gatedInTime) problems.push(`${tag}: affiliate links not gated within 12 s`);
      await page.waitForTimeout(200);
      const r = await page.evaluate(R21_NOTE_AUDIT);
      if (r.direct === 0) problems.push(`${tag}: no gated «Direkte link» label (gate not applicable)`);
      for (const i of r.issues.slice(0, 6)) problems.push(`${tag}: ${i}`);
      if (shotsDir && scheme === "dark" && width === 390) await page.screenshot({ path: `${shotsDir}/r21_note_dark_390${route.replace(/[\/.]/g, "_")}.png`, fullPage: false });
      const accepted = await page.evaluate(() => {
        const b = [...document.querySelectorAll(".tj-consent button")].find((x) => x.textContent.trim() === "Accepter alle");
        if (!b) return false;
        b.click();
        return true;
      });
      if (!accepted) problems.push(`${tag}: «Accepter alle» missing`);
      await page.waitForTimeout(900);
      const after = await page.evaluate(() => ({ notes: document.querySelectorAll("[data-tj-direct-note]").length, reklame: [...document.querySelectorAll(".tj-reklamelink")].filter((x) => { const cs = getComputedStyle(x); const r = x.getBoundingClientRect(); return cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0; }).length }));
      if (after.notes) problems.push(`${tag}: explanation note not removed after «Accepter alle»`);
      if (r.reklame === 0 && after.reklame === 0 && r.direct > 0) problems.push(`${tag}: «Reklamelink» did not come back after accept`);
      checked.r21Note = (checked.r21Note ?? 0) + 1;
      await context.close();
    }
  }
}

// 8c) footer year and single update date on static pages.
for (const scheme of ["light", "dark"]) {
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: heightFor(width) }, colorScheme: scheme });
    await context.addInitScript(seedConsent);
    const page = await context.newPage();
    for (const route of R21_STATIC) {
      const res = await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
      if (!res || !res.ok()) { problems.push(`r21 year ${scheme} ${width}px ${route}: HTTP ${res?.status()}`); continue; }
      await page.waitForTimeout(150);
      const issues = await page.evaluate(R21_STATIC_AUDIT, R21_YEAR);
      for (const i of issues) problems.push(`r21 year ${scheme} ${width}px ${route}: ${i}`);
      checked.r21Year = (checked.r21Year ?? 0) + 1;
    }
    await context.close();
  }
}

// 8d) store pages (incl. house-lab and soundliving): Danish dates, no store CVR/phone.
for (const scheme of ["light", "dark"]) {
  for (const width of [390, 1280, 1920]) {
    const context = await browser.newContext({ viewport: { width, height: heightFor(width) }, colorScheme: scheme });
    await context.addInitScript(seedConsent);
    const page = await context.newPage();
    for (const route of ["/butikker/soundliving", "/butikker/house-lab"]) {
      const res = await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
      if (!res || !res.ok()) { problems.push(`r21 store ${scheme} ${width}px ${route}: HTTP ${res?.status()}`); continue; }
      await page.waitForTimeout(150);
      for (const i of await page.evaluate(R21_STORE_AUDIT)) problems.push(`r21 store ${scheme} ${width}px ${route}: ${i}`);
      checked.r21Store = (checked.r21Store ?? 0) + 1;
    }
    await context.close();
  }
}

// 8e) coupon cards: visible store name on every card.
for (const scheme of ["light", "dark"]) {
  for (const width of [390, 1280, 1920]) {
    const context = await browser.newContext({ viewport: { width, height: heightFor(width) }, colorScheme: scheme });
    await context.addInitScript(seedConsent);
    const page = await context.newPage();
    const tag = `r21 coupon ${scheme} ${width}px /rabatkoder`;
    await page.goto(BASE + "/rabatkoder", { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(250);
    const r = await page.evaluate(R21_COUPON_AUDIT);
    if (r.cards === 0) problems.push(`${tag}: no coupon cards`);
    for (const i of r.issues.slice(0, 8)) problems.push(`${tag}: ${i}`);
    if (r.cards) checked.r21Coupon = Math.max(checked.r21Coupon ?? 0, r.cards);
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

if (!checked.consent || !checked.tcf || !checked.favicon || !checked.affiliate || !checked.secure || !checked.r20 || !checked.r21Dialog || !checked.r21Note || !checked.r21Year || !checked.r21Store || !checked.r21Coupon) problems.push(`gate did not complete all checks (${JSON.stringify(checked)})`);
if (problems.length) {
  console.error(`FAIL: round-18 gate found ${problems.length} problem(s):`);
  const shown = problems.length > 400 ? [...problems.slice(0, 340), `… ${problems.length - 400} more page-audit problem(s)`, ...problems.slice(-60)] : problems;
  for (const p of shown) console.error(" - " + p);
  process.exit(1);
}
console.log(`ROUND 18 GATE OK: ${WIDTHS.join("/")} px light+dark, ${ROUTES.length} routes, consent flows (no analytics before choice), TCF CMP deferral, favicon`);
console.log(`ROUND 19 CHECKS OK: affiliate links direct without marketing consent at 390/1280 px (${AFF_ROUTES.length} routes, click reaches no network), restored after accept; tj_consent Secure on HTTPS`);
console.log(`ROUND 20 CHECKS OK: title + date inside the content column on ${R20_STATIC.length} static pages; ${R20_CARDS.join(", ")} cards at ${WIDTHS.join("/")} px light+dark — no badge over the «Direkte link» label, no picture over a store name, no clipped store name (${checked.r20} page checks)`);
console.log(`ROUND 21 CHECKS OK: consent dialog (light+dark, ${WIDTHS.join("/")} px, ${R21_DIALOG_ROUTES.length} routes + footer reopen) with 4.5:1 text and all three buttons (${checked.r21Dialog} checks); «Direkte link» explanation note on ${R21_NOTE_ROUTES.length} routes at 390/1280 px light+dark, removed after accept (${checked.r21Note}); footer © ${R21_YEAR} and one date on ${R21_STATIC.length} static pages (${checked.r21Year}); store pages Danish dates, no store CVR/phone (${checked.r21Store}); coupon store names visible (${checked.r21Coupon} cards)`);
