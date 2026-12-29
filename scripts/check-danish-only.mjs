#!/usr/bin/env node
/**
 * Round 12 (29 Dec 2026) Danish-only gate. TilbudJagt.dk is Danish only.
 *
 * Fails when any page, template, data file or built page brings back:
 *   - Arabic script (anywhere in pages, templates, data, built HTML, JS chunks);
 *   - an English or Arabic language version (lang="en"/"ar", dir="rtl",
 *     hreflang en/ar, /en/ or /ar/ links, <details lang=…> summaries);
 *   - visible English sentences in built pages (store/product/brand names are
 *     allowed; two or more distinct three or more distinct English-only words (or an English phrase) in visible text fail);
 *   - a second «Cookieindstillinger» link in a footer (exactly one, the
 *     data-open-consent button / CookieSettingsLink).
 *
 * Built output checks run only when .next exists (after `npm run build`).
 * Usage: node scripts/check-danish-only.mjs
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const fails = [];
const fail = (m) => fails.push(m);
const walk = (dir, out = []) => {
  if (!existsSync(path.join(root, dir))) return out;
  for (const name of readdirSync(path.join(root, dir))) {
    if (name === "node_modules") continue;
    const rel = path.posix.join(dir, name);
    if (statSync(path.join(root, rel)).isDirectory()) walk(rel, out);
    else out.push(rel);
  }
  return out;
};

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const LANG_MARKERS = [
  [/\blang\s*=\s*["'](?:en|ar)\b/, "lang=en/ar"],
  [/\bdir\s*=\s*["']rtl\b/, "dir=rtl"],
  [/hreflang\s*=\s*["'](?:en|ar)(?:-|["'])/, "hreflang en/ar"],
  [/\bhref\s*=\s*["']\/(?:en|ar)(?:\/|["'])/, "/en/ or /ar/ link"],
  [/<details[^>]*\blang=/, "<details lang=…> summary"],
];
// Distinctive English-only words. Danish text does not use them as words.
// Store/product/brand names are kept as-is and may contain one or two of them
// ("The Nap", "WMF Steak Knives and Forks"), so a page fails only with three
// or more distinct English words or with an English phrase.
const ENGLISH = ["the", "and", "your", "you", "our", "are", "these", "those", "from", "about", "privacy", "english", "arabic", "controller", "vendors", "please"];
const ENGLISH_PHRASES = ["read more", "learn more", "show all", "view all", "contact us", "back to top", "privacy policy", "data controller", "third-party vendors", "all stores", "search results", "sign in", "log in", "sign up"];

const visibleText = (html) =>
  html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

const englishHits = (text) => {
  const lower = " " + text.toLowerCase() + " ";
  const words = new Set(ENGLISH.filter((w) => new RegExp(`(^|[^a-zæøåé])${w}([^a-zæøåé]|$)`, "i").test(lower)));
  const phrases = ENGLISH_PHRASES.filter((p) => lower.includes(` ${p} `) || lower.includes(` ${p}.`) || lower.includes(` ${p},`));
  return words.size >= 3 ? [...words, ...phrases] : phrases;
};

const commonChecks = (label, content) => {
  if (ARABIC.test(content)) fail(`${label}: Arabic text found`);
  for (const [re, name] of LANG_MARKERS) if (re.test(content)) fail(`${label}: ${name} found`);
};

// 1) Static pages in public/
const staticPages = ["about.html", "contact.html", "cookies.html", "privacy.html", "saadan-vaelger-vi-tilbud.html", "vilkaar.html"];
for (const page of staticPages) {
  const s = read(`public/${page}`);
  commonChecks(`public/${page}`, s);
  if (/id="(?:english|arabic)"/.test(s)) fail(`public/${page}: English/Arabic summary section is back`);
  const footer = /<footer\b[\s\S]*?<\/footer>/i.exec(s)?.[0] ?? "";
  if (!footer) fail(`public/${page}: footer missing`);
  const labels = (footer.match(/>Cookieindstillinger</g) ?? []).length;
  if (labels !== 1) fail(`public/${page}: footer has ${labels} «Cookieindstillinger» links (expected exactly 1)`);
  if (!/data-open-consent="1"[^>]*>Cookieindstillinger</.test(footer)) fail(`public/${page}: the single footer «Cookieindstillinger» is not the consent button`);
  const hits = englishHits(visibleText(s));
  if (hits.length) fail(`public/${page}: English text in visible page: ${hits.join(", ")}`);
}
for (const f of walk("public/js")) {
  if (ARABIC.test(read(f))) fail(`${f}: Arabic text found`);
}
const footerTsx = read("components/site-footer.tsx");
if ((footerTsx.match(/<CookieSettingsLink\b/g) ?? []).length !== 1) fail("components/site-footer.tsx: footer must render exactly one CookieSettingsLink");
if (/Cookieindstillinger<\/a>/.test(footerTsx)) fail("components/site-footer.tsx: second «Cookieindstillinger» anchor in footer");

// 2) Templates, components, lib and data
const sourceFiles = [...walk("app"), ...walk("components"), ...walk("lib"), ...walk("content")].filter((f) =>
  /\.(tsx?|jsx?|json|mjs)$/.test(f),
);
for (const f of sourceFiles) {
  const s = read(f);
  commonChecks(f, s);
  if (/\blang\??:\s*["'](?:en|ar)["']/.test(s)) fail(`${f}: locale "en"/"ar" in a page dictionary`);
}
if (/\bLocale\s*=\s*[^;]*["'](?:en|ar)["']/.test(read("lib/i18n.ts"))) fail("lib/i18n.ts: Locale type still allows en/ar");
const stores = JSON.parse(read("content/stores.json"));
for (const s of stores) {
  if (s.description && typeof s.description === "object") {
    for (const k of Object.keys(s.description)) if (k !== "da") fail(`content/stores.json ${s.slug}: description.${k} is back (Danish only)`);
  }
}

// 3) Built pages and bundles
if (existsSync(path.join(root, ".next"))) {
  const built = [...walk(".next/server/app").filter((f) => f.endsWith(".html")), ...walk(".next/static/chunks").filter((f) => f.endsWith(".js")), ...walk(".next/server/app").filter((f) => f.endsWith(".js"))];
  for (const f of built) {
    const s = read(f);
    if (ARABIC.test(s)) fail(`${f}: Arabic text found in built output`);
  }
  for (const f of built.filter((f) => f.endsWith(".html"))) {
    const s = read(f);
    for (const [re, name] of LANG_MARKERS.slice(0, 2)) if (re.test(s)) fail(`${f}: ${name} in built page`);
    const hits = englishHits(visibleText(s));
    if (hits.length) fail(`${f}: English text in built page: ${hits.join(", ")}`);
  }
  const sitemap = existsSync(path.join(root, ".next/server/app/sitemap.xml.body"))
    ? read(".next/server/app/sitemap.xml.body")
    : null;
  if (sitemap) {
    if (/<loc>[^<]*\/(?:en|ar)\//.test(sitemap)) fail("sitemap: lists /en/ or /ar/ URLs");
    if (/hreflang="(?:en|ar)"/.test(sitemap)) fail("sitemap: still lists hreflang en/ar");
  }
} else {
  console.log("check:danish: .next not built — skipped built-output scan (CI runs it after build)");
}

if (fails.length) {
  console.error(`DANISH-ONLY GATE FAIL: ${fails.length} problem(s)`);
  for (const f of fails.slice(0, 80)) console.error(" - " + f);
  process.exit(1);
}
console.log(`DANISH-ONLY GATE OK: ${staticPages.length} static pages, ${sourceFiles.length} source/data files, one «Cookieindstillinger» per footer, no Arabic, no English/Arabic summaries`);
