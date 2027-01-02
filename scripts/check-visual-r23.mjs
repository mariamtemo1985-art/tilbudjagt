#!/usr/bin/env node
/**
 * Round 23 visual gate (2 Jan 2027), 320/390/768/1280/1920 px, light + dark.
 * Fails if any defect found in the 2 Jan audit comes back in the browser:
 *  - «Reklamelink» / partner-ads href visible before marketing consent;
 *  - cookie banner missing on a first visit, cut text, unclear close button;
 *  - header without a working light/dark switch, menu on two lines;
 *  - search selects without a name, URL rewritten while typing;
 *  - coupon card without expiry line, «Uge» without year, raw 4+ digit prices;
 *  - Christmas guides first in January, empty gift-table rows, English UI words;
 *  - back link glued to the title, 404 without header/footer/search.
 *
 * Usage: node scripts/check-visual-r23.mjs [baseUrl]   (default http://127.0.0.1:3100)
 */
import { chromium } from "playwright";

const BASE = (process.argv[2] ?? process.env.VISUAL_BASE ?? "http://127.0.0.1:3100").replace(/\/$/, "");
const WIDTHS = (process.env.VISUAL_WIDTHS ?? "320,390,768,1280,1920").split(",").map(Number);
const ROUTES = ["/", "/butikker", "/butikker/house-lab", "/butikker/soundliving", "/ugens-tilbud", "/rabatkoder",
  "/guides", "/guides/julegaver-under-300-kroner", "/tilbud/mobiltelefoner", "/about.html", "/vip"];
const NET = /(^|\.)(partner-ads\.com|awin1\.com|adtraction\.com)([/?]|$)/i;
const EN_WORDS = /\b(the|and|search|sign up|log in|read more|shop now|buy now|add to cart|privacy policy|cookie settings)\b/i;
const problems = [];
const checked = { banner: 0, theme: 0, search: 0, routes: 0 };
const browser = await chromium.launch();
const heightFor = (w) => (w <= 390 ? 844 : w <= 768 ? 1024 : 900);

for (const scheme of ["light", "dark"]) {
  for (const width of WIDTHS) {
    const context = await browser.newContext({ viewport: { width, height: heightFor(width) }, colorScheme: scheme });
    const page = await context.newPage();
    for (const route of ROUTES) {
      const tag = `${scheme} ${width}px ${route}`;
      const res = await page.goto(BASE + route, { waitUntil: "load", timeout: 45000 });
      await page.waitForTimeout(700);
      if (!res || !res.ok()) { problems.push(`${tag}: HTTP ${res?.status()}`); continue; }
      const found = await page.evaluate(({ NET_SRC, EN_SRC }) => {
        const out = [];
        const NET = new RegExp(NET_SRC, "i");
        const EN = new RegExp(EN_SRC, "i");
        const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
        // 1) labels
        for (const a of document.querySelectorAll("a")) {
          const href = a.getAttribute("href") || "";
          if (NET.test(href)) out.push(`network href visible: ${href.slice(0, 70)}`);
        }
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = walker.nextNode())) {
          if (!/Reklamelink/.test(n.nodeValue)) continue;
          const p = n.parentElement; if (!p || !visible(p)) continue;
          if (p.closest("[data-tj-direct-note], .tj-direct-note")) continue;
          out.push(`«Reklamelink» visible before consent: ${n.nodeValue.trim().slice(0, 60)}`);
          break;
        }
        // 2) banner on first visit
        const dlg = document.querySelector(".tj-consent");
        if (!dlg) out.push("cookie banner not shown on first visit");
        else {
          const body = dlg.querySelector(".tj-consent-body");
          if (body && body.scrollHeight > body.clientHeight + 2) out.push("cookie banner text clipped");
          const close = dlg.querySelector(".tj-consent-close");
          if (!close) out.push("cookie banner has no close button");
          else if (!/Luk/.test(close.textContent || "")) out.push("cookie banner close button has no «Luk»");
          const hdr = document.querySelector("header");
          if (hdr && visible(hdr)) {
            const a = hdr.getBoundingClientRect(), b = dlg.getBoundingClientRect();
            if (!(b.bottom <= a.top || b.top >= a.bottom || b.right <= a.left || b.left >= a.right)) out.push("cookie banner covers the header");
          }
        }
        // 3) theme switch
        const t = document.querySelector("[data-tj-theme-toggle]");
        if (!t) out.push("no theme switch in header");
        else { const r = t.getBoundingClientRect(); if (r.width < 44 || r.height < 44) out.push(`theme switch ${Math.round(r.width)}x${Math.round(r.height)} < 44`); }
        // 4) desktop menu on one line
        if (window.innerWidth >= 1280) {
          const links = [...document.querySelectorAll("header nav.nav a")].filter(visible);
          const tops = new Set(links.map((l) => Math.round(l.getBoundingClientRect().top)));
          if (tops.size > 1) out.push("header menu wraps on two lines");
          if (!links.some((l) => /Alle tilbud/.test(l.textContent))) out.push("header menu misses «Alle tilbud»");
        }
        // 5) «Uge» with year
        const ug = [...document.querySelectorAll("body *")].filter((e) => e.children.length === 0 && /Uge \d+/i.test(e.textContent || ""));
        for (const e of ug.slice(0, 6)) if (!/Uge \d+[,\s]+(19|20)\d{2}/i.test(e.textContent)) out.push(`«${e.textContent.trim().slice(0, 30)}» without year`);
        // 6) coupon expiry
        for (const c of document.querySelectorAll(".coupon-card")) {
          if (!/Gyldig til:|Udløbsdato: ikke oplyst/.test(c.textContent || "")) out.push(`coupon card without expiry: ${(c.querySelector("h3")?.textContent || "").slice(0, 40)}`);
        }
        // 7) raw 4+ digit prices
        const m = /(^|[\s>"(])(\d{4,}) kr/.exec(document.body.innerText || "");
        if (m && !/(20|19)\d{2}\b/.test(m[2])) out.push(`price without thousand separator: ${m[2]} kr`);
        // 8) gift table rows non-empty
        for (const row of document.querySelectorAll(".guide-price-picks tbody tr")) {
          const cells = [...row.querySelectorAll('td[data-label="Pris"]')].map((td) => (td.textContent || "").trim());
          if (!cells.length || cells.some((c) => c === "–" || c === "" || /Ikke i vores feeds/.test(c))) out.push("gift table row without a price");
          if (!row.closest(".table-scroll")) out.push("guide table not inside .table-scroll");
          break;
        }
        // 9) English UI words in visible text (skip store/product names marked translate=no)
        const clone = document.body.cloneNode(true);
        clone.querySelectorAll("script,style,[translate=no],.tj-reklamelink,.code-copy").forEach((e) => e.remove());
        const m2 = EN.exec((clone.textContent || "").replace(/\s+/g, " "));
        if (m2) out.push(`English UI word «${m2[0]}»`);
        return out;
      }, { NET_SRC: NET.source, EN_SRC: EN_WORDS.source });
      for (const f of found) problems.push(`${tag}: ${f}`);
      checked.routes += 1;

      // Theme toggle actually flips the scheme
      if (route === "/") {
        const before = await page.evaluate(() => document.documentElement.getAttribute("data-tj-theme"));
        await page.click("[data-tj-theme-toggle]");
        await page.waitForTimeout(150);
        const after = await page.evaluate(() => document.documentElement.getAttribute("data-tj-theme"));
        if (before === after || !["light", "dark"].includes(after)) problems.push(`${tag}: theme switch did not change the theme`);
        else checked.theme += 1;
        await page.evaluate(() => { localStorage.removeItem("tilbudjagt_theme"); document.documentElement.removeAttribute("data-tj-theme"); });
      }

      // Guides: finished season never first
      if (route === "/guides") {
        const first = await page.evaluate(() => [...document.querySelectorAll(".guides-list .guide-card, .guides-list article")].slice(0, 4).map((c) => c.textContent || ""));
        const list = first.length ? first : await page.evaluate(() => [...document.querySelectorAll("article")].slice(0, 4).map((c) => c.textContent || ""));
        if (/jule/i.test(list[0] || "")) problems.push(`${tag}: a Christmas guide is still first`);
      }
      // Back link not glued to the title
      if (route.startsWith("/guides/")) {
        const gap = await page.evaluate(() => {
          const back = document.querySelector(".back-link"); if (!back) return null;
          let next = back.nextElementSibling; while (next && !(next.matches("h1, h2") || next.querySelector("h1, h2"))) next = next.nextElementSibling; if (next && !next.matches("h1, h2")) next = next.querySelector("h1, h2");
          return next ? next.getBoundingClientRect().top - back.getBoundingClientRect().bottom : null;
        });
        if (gap === null) problems.push(`${tag}: no back link`);
        else if (gap < 2) problems.push(`${tag}: back link glued to the title (${gap.toFixed(1)}px)`);
      }
    }
    // Search interaction (homepage, no submit -> no URL change; Enter -> ?q=)
    if (width <= 768) {
      await page.goto(BASE + "/", { waitUntil: "load" });
      await page.evaluate(() => document.querySelector(".tj-consent-close")?.click());
      const url0 = page.url();
      await page.fill("#ps-input", "kaffe");
      await page.waitForTimeout(150);
      if (page.url() !== url0) problems.push(`${scheme} ${width}px: typing changed the URL`);
      await page.waitForTimeout(900);
      const names = await page.evaluate(() => ["ps-store", "ps-max", "ps-sort"].map((id) => {
        const s = document.getElementById(id);
        if (!s) return `${id} missing`;
        const lab = s.labels && s.labels.length ? s.labels[0].textContent.trim() : "";
        return lab ? "" : `${id} without label`;
      }).filter(Boolean));
      for (const p of names) problems.push(`${scheme} ${width}px: ${p}`);
      await page.press("#ps-input", "Enter");
      await page.waitForTimeout(500);
      if (!/[?&]q=kaffe/.test(page.url())) problems.push(`${scheme} ${width}px: submitted search did not update ?q=`);
      checked.search += 1;
    }
    await context.close();
  }
}

// 404 keeps header, full footer and search at phone width, light + dark
for (const scheme of ["light", "dark"]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme });
  const page = await context.newPage();
  const res = await page.goto(BASE + "/denne-side-findes-ikke-r23", { waitUntil: "load" });
  if (!res || res.status() !== 404) problems.push(`${scheme} 390px 404: HTTP ${res?.status()}`);
  const info = await page.evaluate(() => ({
    header: !!document.querySelector("header"),
    footerLinks: document.querySelectorAll('[data-site-footer-links="1"] a').length,
    search: !!document.querySelector("input, .ps-form"),
  }));
  if (!info.header) problems.push(`${scheme} 390px 404: no header`);
  if (info.footerLinks < 15) problems.push(`${scheme} 390px 404: footer has ${info.footerLinks} links`);
  if (!info.search) problems.push(`${scheme} 390px 404: no search`);
  await context.close();
}

await browser.close();
if (!checked.theme || !checked.search || checked.routes < ROUTES.length * WIDTHS.length * 2) problems.push(`gate did not complete (${JSON.stringify(checked)})`);
if (problems.length) {
  console.error(`FAIL: round-23 gate found ${problems.length} problem(s)`);
  for (const p of problems.slice(0, 200)) console.error(" - " + p);
  process.exit(1);
}
console.log(`ROUND 23 GATE OK: ${WIDTHS.join("/")} px light+dark, ${ROUTES.length} routes (${checked.routes} page checks): no «Reklamelink»/network href before consent, banner on first visit with «Luk», theme switch (${checked.theme}), search labels + no URL rewrite (${checked.search}), coupon expiry, week year, prices, guides order, back links, 404`);
