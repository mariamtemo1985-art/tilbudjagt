#!/usr/bin/env node
/**
 * Rendered-HTML affiliate disclosure gate (runs in CI after `npm run build`).
 *
 * Fails when any external commercial anchor in out/**.html
 *   - is missing rel="sponsored nofollow noopener" or target="_blank", or
 *   - does not contain the visible "Reklamelink" disclosure inside the anchor.
 * Internal links (same-site store detail pages) are not affiliate clicks and
 * are skipped.
 *
 * Usage: node scripts/affiliate-disclosure-gate.mjs [dir=.next/server/app]
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const dir = path.resolve(process.argv[2] || ".next/server/app");
const walk = (d, out = []) => {
  for (const name of readdirSync(d)) {
    const p = path.join(d, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith(".html")) out.push(p);
  }
  return out;
};
const files = walk(dir);
const problems = [];
let external = 0;
for (const file of files) {
  const html = readFileSync(file, "utf8");
  for (const m of html.matchAll(/<a\b[\s\S]*?<\/a>/g)) {
    const anchor = m[0];
    const opening = anchor.match(/^<a\b[^>]*>/)[0];
    if (!/data-affiliate="1"/.test(opening)) continue;
    const href = (opening.match(/href="([^"]*)"/) || [])[1] || "";
    if (!/^https?:\/\//.test(href) || /(^|\/\/)(www\.)?tilbudjagt\.dk(\/|$|:)/.test(href)) continue;
    external += 1;
    const rel = (opening.match(/rel="([^"]*)"/) || [])[1] || "";
    const where = path.relative(dir, file);
    if (!/sponsored/.test(rel) || !/nofollow/.test(rel) || !/noopener/.test(rel)) {
      problems.push(`${where}: rel missing sponsored/nofollow/noopener (${href})`);
    }
    if (!/target="_blank"/.test(opening)) problems.push(`${where}: target="_blank" missing (${href})`);
    if (!/Reklamelink/.test(anchor)) problems.push(`${where}: visible Reklamelink disclosure missing inside anchor (${href})`);
  }
}
// Round 18 (31 Dec 2026): every deals / coupon / store page must also carry a
// readable commission disclosure, with the label outside screen-reader-only text.
const pageProblems = [];
let disclosedPages = 0;
for (const file of files) {
  const rel = path.relative(dir, file).split(path.sep).join("/");
  const isStore = /(^|\/)butikker\/[^/]+\.html$/.test(rel);
  const isPage = isStore || /(^|\/)(ugens-tilbud|tilbud(\/[^/]+)?|rabatkoder|tilbud)\.html$/.test(rel);
  if (!isPage) continue;
  disclosedPages += 1;
  const html = readFileSync(file, "utf8");
  const visible = html.replace(/<([a-z]+)\b[^>]*class="[^"]*sr-only[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, "");
  const text = visible.replace(/<[^>]+>/g, " ");
  const hasAffiliate = /data-affiliate="1"/.test(html);
  // Commission must be stated in a visible sentence (<p>/<li>), not only a table label.
  const paraWithProvision = [...visible.matchAll(/<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].some(
    (m) => /provision/i.test(m[2].replace(/<[^>]+>/g, " ")),
  );
  if (hasAffiliate) {
    if (!/Reklamelink/.test(text)) pageProblems.push(`${rel}: visible «Reklamelink» missing on the page`);
  } else if (isStore && !/Direkte link uden provision/.test(text) && !/Ingen verificerede tilbud/.test(text)) {
    pageProblems.push(`${rel}: directory store page without «Direkte link uden provision» / «Ingen verificerede tilbud»`);
  }
  if (!paraWithProvision) pageProblems.push(`${rel}: visible commission disclosure paragraph («provision») missing`);
  if (!/Din pris ændres ikke/.test(text)) pageProblems.push(`${rel}: «Din pris ændres ikke» missing`);
}
if (disclosedPages < 10) pageProblems.push(`only ${disclosedPages} deals/store pages checked`);
if (problems.length === 0 && pageProblems.length) {
  console.error("AFFILIATE DISCLOSURE GATE FAILED:\n - " + pageProblems.slice(0, 40).join("\n - "));
  process.exit(1);
}
if (files.length === 0) {
  console.error("affiliate disclosure gate: no built HTML found in " + dir);
  process.exit(1);
}
if (problems.length) {
  console.error("AFFILIATE DISCLOSURE GATE FAILED:\n - " + [...new Set(problems)].slice(0, 40).join("\n - "));
  process.exit(1);
}
console.log(`AFFILIATE DISCLOSURE GATE OK: ${external} external affiliate links across ${files.length} pages labelled inside the link with rel+target; ${disclosedPages} deals/store pages with visible Reklamelink + commission disclosure`);
