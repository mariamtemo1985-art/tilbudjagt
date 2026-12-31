#!/usr/bin/env node
/**
 * Round 20 gate (31 Dec 2026, independent check on the live site):
 *
 * 1. /about.html at 1920 px: «Om TilbudJagt.dk» and the «Senest opdateret»
 *    date sat at the left screen edge, outside the centred content column.
 *    Rule: in every static page (public/*.html, body.site-static) each <h1>
 *    and each .tj-legal-updated must sit inside <main class="wrap">, so the
 *    title and date share the content column with the cards at every width.
 *    (Browser proof: check-visual-r18 section 7.)
 * 2. /ugens-tilbud: the -NN % badge overlapped the «Direkte link» label and
 *    the product image cut the store name. Root cause: the consent guard
 *    swaps class tj-reklamelink -> tj-direct-label, and the overlay rules
 *    (bottom bar of the image, z-index) only matched tj-reklamelink, so the
 *    label fell into normal flow under the badge and the image overflowed
 *    onto the store name.
 *    Rule: every CSS rule that styles or places the disclosure label must
 *    match both classes (.tj-reklamelink and .tj-direct-label in the same
 *    selector), and the guard must keep producing tj-direct-label.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const problems = [];
const fail = (msg) => problems.push(msg);

// ---------- 1. Static pages: h1 and date inside main.wrap ----------
const htmlFiles = readdirSync(join(root, "public")).filter((n) => n.endsWith(".html")).sort();
let staticPages = 0;
for (const name of htmlFiles) {
  const html = read("public/" + name);
  if (!/class="site-static"/.test(html)) continue;
  staticPages++;
  const mains = [...html.matchAll(/<main\b[^>]*>[\s\S]*?<\/main>/g)];
  const wrapMains = mains.filter((m) => /<main[^>]*class="[^"]*\bwrap\b/.test(m[0]));
  const h1s = [...html.matchAll(/<h1\b[^>]*>/g)];
  const dates = [...html.matchAll(/<p class="tj-legal-updated">/g)];
  if (h1s.length === 0) fail(`${name}: no <h1>`);
  if (wrapMains.length !== 1) { fail(`${name}: expected exactly one <main class="wrap">, found ${wrapMains.length}`); continue; }
  const [start, end] = [wrapMains[0].index, wrapMains[0].index + wrapMains[0][0].length];
  for (const h of h1s) if (h.index < start || h.index >= end) fail(`${name}: <h1> is outside <main class="wrap"> (left screen edge at wide viewports)`);
  for (const d of dates) if (d.index < start || d.index >= end) fail(`${name}: .tj-legal-updated is outside <main class="wrap">`);
  if (/<\/main>[\s\S]*<h1\b/.test(html) || /<\/main>[\s\S]*<p class="tj-legal-updated">/.test(html)) fail(`${name}: title/date after </main>`);
}

// ---------- 2. Disclosure label CSS must cover both classes ----------
const cssFiles = ["app/globals.css", ...readdirSync(join(root, "public", "css")).filter((n) => n.endsWith(".css")).map((n) => join("public", "css", n))];
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
// Split a selector list on top-level commas only (commas inside :is() stay).
const splitSelectors = (list) => {
  const out = [];
  let depth = 0, cur = "";
  for (const ch of list) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur);
  return out;
};
for (const file of cssFiles) {
  const css = stripComments(read(file));
  for (const rule of css.matchAll(/([^{}]+)\{/g)) {
    const selectors = splitSelectors(rule[1]);
    for (const sel of selectors) {
      if (!/\.tj-reklamelink\b/.test(sel)) continue;
      if (!/\.tj-direct-label\b/.test(sel)) fail(`${file}: selector «${sel.trim().slice(0, 120)}» styles .tj-reklamelink but not .tj-direct-label (gated label loses its placement)`);
    }
  }
}
const globals = stripComments(read("app/globals.css"));
// The image label is a bottom bar on the picture in every state.
for (const part of ["\\.deal-image", "\\.home-weekly-image", "\\.store-card-main"]) {
  const re = new RegExp(`${part}[^{}]*:is\\(\\.tj-reklamelink,\\.tj-direct-label\\)[^{}]*\\{[^}]*position:absolute`);
  if (!re.test(globals)) fail(`app/globals.css: no absolute bottom-bar rule for the label in ${part.replace(/\\\\/g, "")} covering both classes`);
}

// ---------- 3. Guard keeps producing the gated class ----------
const guard = read("public/js/affiliate-guard.js");
if (!guard.includes("tj-direct-label")) fail("affiliate-guard.js: no longer sets tj-direct-label on gated links");
if (!/classList\.toggle\("tj-direct-label"/.test(guard)) fail("affiliate-guard.js: tj-direct-label is not toggled with the consent mode");
if (!/classList\.toggle\("tj-reklamelink"/.test(guard)) fail("affiliate-guard.js: tj-reklamelink is not restored after consent");

if (problems.length) {
  console.error(`FAIL: round-20 gate found ${problems.length} problem(s):`);
  for (const p of problems) console.error(" - " + p);
  process.exit(1);
}
console.log(`ROUND 20 STATIC GATE OK: h1 + date inside main.wrap on ${staticPages} static pages; every .tj-reklamelink CSS rule also matches .tj-direct-label (${cssFiles.length} CSS files); guard produces tj-direct-label`);
