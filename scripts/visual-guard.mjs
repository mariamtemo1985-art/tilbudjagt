#!/usr/bin/env node
/**
 * Visual guard (round 6): blocks regressions of the four live-check fixes.
 *  1. Cookie FAB must not overlap any visible text at phone width (390x844).
 *  2. Default search examples (Danspil/Sharpie cards) must be clearly labelled
 *     "Eksempel" before a real search and hidden once a search is active.
 *  3. Gift-guide source links must be absolute https:// links (never "/https://").
 *  4. No stray email text / markup above the page header (privacy page).
 *
 * Requires a running server: BASE_URL=http://localhost:3100 node scripts/visual-guard.mjs
 * Chromium is taken from PUPPETEER_EXECUTABLE_PATH or "chromium".
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = (process.env.BASE_URL || "http://localhost:3100").replace(/\/$/, "");
const CHROME = process.env.PUPPETEER_EXECUTABLE_PATH || "chromium";
const W = 390, H = 844;
const errors = [];
const fail = (m) => errors.push(m);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const FAB_PAGES = ["/", "/ugens-tilbud", "/guides/julegaver-under-300-kroner", "/butikker", "/privacy.html", "/rabatkoder"];
const SCROLLS = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1];

const PROBE = `(() => {
  const f = document.querySelector('.tj-consent-fab');
  if (!f) return { ok: false, why: 'no fab' };
  const q = f.getBoundingClientRect();
  const R = { l: q.left, t: q.top, r: q.right, b: q.bottom };
  const hits = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n; const seen = new Set();
  while ((n = w.nextNode())) {
    const t = n.textContent.trim();
    if (!t) continue;
    const el = n.parentElement;
    if (!el || seen.has(el) || el.closest('.tj-consent, .tj-consent-fab')) continue;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    for (const r of rg.getClientRects()) {
      if (r.width < 1 || r.height < 1) continue;
      if (r.right > R.l && r.left < R.r && r.bottom > R.t && r.top < R.b) {
        seen.add(el); hits.push(t.slice(0, 40)); break;
      }
    }
  }
  return { ok: hits.length === 0, fab: [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)], hits };
})()`;

function startBrowser() {
  const port = 9410 + Math.floor(Math.random() * 200);
  const profile = mkdtempSync(join(tmpdir(), "tj-vguard-"));
  const proc = spawn(CHROME, [
    "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
    `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "about:blank",
  ], { stdio: "ignore" });
  return { proc, port, profile, stop() { try { proc.kill("SIGKILL"); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} } };
}

async function waitBrowser(port) {
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return; } catch {}
    await sleep(250);
  }
  throw new Error("chromium did not start");
}

async function openPage(port, url) {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.error ? { __error: m.error.message || JSON.stringify(m.error) } : m.result); pend.delete(m.id); } };
  const send = (method, params = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (!r) return undefined; if (r.__error) { console.error('CDP evaluate error:', r.__error, '|', expr.slice(0, 80)); return undefined; } if (r.exceptionDetails) { console.error('JS exception:', r.exceptionDetails.text, r.exceptionDetails.exception && r.exceptionDetails.exception.description); return undefined; } return r.result ? r.result.value : undefined; };
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: true });
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  return { send, ev, close: () => { try { ws.close(); } catch {} return fetch(`http://127.0.0.1:${port}/json/close/${t.id}`); } };
}

async function waitReady(p, timeoutMs = 25000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const st = await p.ev("document.readyState");
    const hasConsent = await p.ev("!!document.querySelector('.tj-consent, .tj-consent-fab')");
    if (st === "complete" && hasConsent) { await sleep(1200); return true; }
    await sleep(300);
  }
  return false;
}

async function dismissAndCheckFab(port, path) {
  const p = await openPage(port, BASE + path);
  try {
    if (!(await waitReady(p))) { fail(`${path}: page/consent did not become ready`); return; }
    await p.ev("(() => { const c = document.querySelector('.tj-consent-close'); if (c) c.click(); return !!c; })()");
    let fabOk = false;
    for (let i = 0; i < 20; i++) { if (await p.ev("!!document.querySelector('.tj-consent-fab')")) { fabOk = true; break; } await sleep(200); }
    if (!fabOk) { fail(`${path}: cookie FAB did not appear after closing the banner`); return; }
    await sleep(300);
    const scrollH = await p.ev("document.documentElement.scrollHeight");
    for (const frac of SCROLLS) {
      await p.ev(`window.scrollTo(0, Math.round(${frac} * (${scrollH} - ${H})))`);
      await sleep(350);
      const r = await p.ev(PROBE);
      if (!r || !r.ok) fail(`${path} @${frac}: cookie FAB covers text ${r && r.hits ? JSON.stringify(r.hits.slice(0, 3)) : r && r.why}`);
    }
  } finally { await p.close(); }
}

async function checkExamples(port) {
  const p = await openPage(port, BASE + "/");
  try {
    if (!(await waitReady(p))) { fail("/: page did not become ready"); return; }
    await p.ev("(() => { const c = document.querySelector('.tj-consent-close'); if (c) c.click(); return 1; })()");
    const before = await p.ev(`(() => ({
      cards: document.querySelectorAll('.compare-card').length,
      badges: document.querySelectorAll('.compare-card .compare-example-badge').length,
      unit: document.querySelectorAll('.home-compare-unit').length,
      note: !!document.querySelector('.compare-examples-note'),
    }))()`);
    if (before.cards > 0 && (!before.note || before.badges < before.cards)) fail(`/: default examples not labelled (cards ${before.cards}, badges ${before.badges}, note ${before.note})`);
    if (before.unit > 0 && !(await p.ev("!!document.querySelector('.home-compare-unit .compare-example-badge')"))) fail("/: unit-price block lacks Eksempel badge");
    await p.ev(`(() => { const i = document.getElementById('ps-input'); const s = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; s.call(i, 'Skyjo'); i.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
    await sleep(1800);
    const after = await p.ev(`(() => ({
      grids: document.querySelectorAll('.home-compare-grid, .home-compare-unit').length,
      note: document.querySelectorAll('.compare-examples-note').length,
      title: document.querySelector('.ps-title') ? document.querySelector('.ps-title').textContent : null,
    }))()`);
    if (after.grids !== 0 || after.note !== 0) fail(`/: default examples still visible during search (${JSON.stringify(after)})`);
    if (!after.title || !after.title.includes("Resultater for")) fail(`/: search result heading missing (${after.title})`);
  } finally { await p.close(); }
}

async function checkGuide(port) {
  const path = "/guides/julegaver-under-300-kroner";
  const p = await openPage(port, BASE + path);
  try {
    if (!(await waitReady(p))) { fail(`${path}: page did not become ready`); return; }
    const hrefs = await p.ev("[...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href'))");
    const bad = hrefs.filter((h) => /^\/https?:/i.test(h));
    if (bad.length) fail(`${path}: broken "/https://" links ${JSON.stringify(bad.slice(0, 3))}`);
    for (const u of [
      "https://forbrug.dk/pressemeddelelser/2026/20261104-klar-til-julehandlen-2026-kend-dine-forbrugerrettigheder",
      "https://taenk.dk/raadgivning/rettigheder/gavekort-tilgodebevis",
    ]) if (!hrefs.includes(u)) fail(`${path}: source link missing ${u}`);
  } finally { await p.close(); }
}

async function checkPrivacy(port) {
  const path = "/privacy.html";
  const p = await openPage(port, BASE + path);
  try {
    if (!(await waitReady(p))) { fail(`${path}: page did not become ready`); return; }
    const stray = await p.ev(`(() => { const h1 = document.querySelector('h1'); if (!h1) return 'no h1';
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; const out = [];
      while ((n = w.nextNode())) { if (h1.contains(n) || n.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING) break; const t = n.textContent.trim(); if (t) out.push(t); }
      return out.join(' '); })()`);
    if (stray !== "no h1" && /support@|">/.test(stray)) fail(`${path}: stray text above header: ${String(stray).slice(0, 80)}`);
    const h1Text = await p.ev("(document.querySelector('h1')||{}).textContent||''");
    if (!h1Text.includes("Privatlivspolitik")) fail(`${path}: header missing`);
  } finally { await p.close(); }
}

/* ---------- run ---------- */
const b = startBrowser();
let checks = 0;
try {
  await waitBrowser(b.port);
  for (const path of FAB_PAGES) { await dismissAndCheckFab(b.port, path); checks += SCROLLS.length; }
  await checkExamples(b.port); checks++;
  await checkGuide(b.port); checks++;
  await checkPrivacy(b.port); checks++;
} catch (e) {
  fail(`visual guard error: ${e.message}`);
} finally { b.stop(); }
if (errors.length) {
  console.error(`VISUAL GUARD FAILED (${errors.length}):`);
  for (const e of errors.slice(0, 40)) console.error(" -", e);
  process.exit(1);
}
console.log(`VISUAL GUARD OK (${checks} checks: cookie FAB vs text, search examples, guide links, privacy header)`);
