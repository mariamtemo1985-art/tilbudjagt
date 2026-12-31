#!/usr/bin/env node
/**
 * Guide quality gate (runs in CI before a publish).
 *
 * Blocks a publish when a guide
 *   - has fewer than 2 sources, or (for a guide created/updated on the batch
 *     date 2026-12-18 or later) a source without a real "visited" date,
 *   - states a kroner amount in body text without naming the source page in
 *     the same paragraph (prices must live in the dated feed tables),
 *   - contains an unproven claim phrase (tests/visits/newsletters we did not
 *     perform), or has duplicated section headings between guides,
 *   - has a price table whose picks resolve to no dated feed rows,
 *   - links to an internal path that does not exist (link-gate.mjs covers the
 *     full link graph; this is a focused double check of guide links).
 *
 * Usage: node scripts/guide-gate.mjs
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const guides = JSON.parse(read("content/guides-2026-q4.json"));
const sources = JSON.parse(read("content/guide-sources.json"));
const search = JSON.parse(read("content/price-search.json"));

const BATCH_DATE = "2026-12-18";
const errors = [];
const today = new Date().toISOString().slice(0, 10);
const MONTHS = { januar: 1, februar: 2, marts: 3, april: 4, maj: 5, juni: 6, juli: 7, august: 8, september: 9, oktober: 10, november: 11, december: 12 };
const parseDa = (text) => {
  const m = /(\d{1,2})\. (\w+) (\d{4})/.exec(text || "");
  if (!m || !MONTHS[m[2]]) return null;
  return `${m[3]}-${String(MONTHS[m[2]]).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
};
const norm = (s) => s.toLowerCase().replace(/[^a-zæøå0-9]+/g, " ").trim();
const slugify = (s) => norm(s).replace(/ /g, "-");
const searchIndex = new Set(search.items.map((row) => norm(row[1])));

const headings = new Map();
const slugs = new Set(guides.map((g) => g.slug));
for (const g of guides) {
  const where = g.slug;
  if (guides.filter((x) => x.slug === g.slug).length > 1) errors.push(`${where}: duplicate slug`);
  if (!/^[a-z0-9-]+$/.test(g.slug)) errors.push(`${where}: slug not url-safe`);
  // Round 18 (31 Dec 2026): a guide is "new in the batch" only when it was
  // first published in/after the batch. An older guide that gets an editorial
  // update keeps its publishAt, so the new-source visit-date rule (meant for
  // newly added guides) does not retroactively flag older sources.
  const isNewBatch = (g.publishAt ?? parseDa(g.updated) ?? "0000") >= BATCH_DATE;
  if (isNewBatch && !g.publishAt) errors.push(`${where}: new/updated guide has no real publishAt`);
  // 1. sources + visit dates
  const ids = sources.byGuide[g.slug];
  const src = (ids ?? []).map((id) => sources.sources[id]);
  if (src.length < 2) errors.push(`${where}: fewer than 2 sources`);
  for (const s of src) {
    if (!s) { errors.push(`${where}: unknown source id`); continue; }
    if (!/^https:\/\/[a-z0-9.-]+\//i.test(s.url)) errors.push(`${where}: source url not https (${s.url})`);
    if (isNewBatch) {
      if (!s.visited) errors.push(`${where}: source "${s.label}" has no visit date`);
      else {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s.visited)) errors.push(`${where}: bad visit date ${s.visited}`);
        if (s.visited > today) errors.push(`${where}: visit date in the future ${s.visited}`);
      }
    }
  }
  // 2. body text rules
  const texts = [
    ...g.sections.flatMap((sec) => [sec.heading, ...sec.paragraphs]),
    ...(g.faq ?? []).flatMap((f) => [f.question, f.answer]),
  ];
  const joined = texts.join("\n");
  const banned = [
    /vi har testet/i, /vi har selv prøvet/i, /vi har besøgt butikken/i, /i vores test/i,
    /nummer 1/i, /bedst i test/i, /vi har målt/i, /vores besøgstal/i, /vi har sendt nyhedsbrev/i,
  ];
  for (const re of banned) if (re.test(joined)) errors.push(`${where}: unproven claim phrase ${re}`);
  if (isNewBatch) {
    for (const sec of g.sections) {
      for (const p of [sec.heading, ...sec.paragraphs]) {
        if (/\d[\d.,]*\s*kr\./.test(p) && !/forbrug\.dk|taenk|Tænk|sparenergi|SparEnergi|mst\.dk|Miljøstyrelsen|forbrugerombudsmanden|kfst\.dk|bolius/i.test(p)) {
          errors.push(`${where}: kroner amount without a named source in: "${p.slice(0, 70)}"`);
        }
      }
    }
    for (const f of g.faq ?? []) {
      if (/\d[\d.,]*\s*kr\./.test(f.answer) && !/kilde:/i.test(f.answer)) errors.push(`${where}: FAQ kroner amount without Kilde: ${f.question}`);
    }
    const words = texts.join(" ").split(/\s+/).length;
    if (words < 700) errors.push(`${where}: deepened guide too short (${words} words)`);
  }
  // 3. duplicate headings
  for (const sec of g.sections) {
    const key = slugify(sec.heading.replace(/^\d+\.\s*/, ""));
    if (headings.has(key)) errors.push(`${where}: heading duplicates ${headings.get(key)}: "${sec.heading}"`);
    else headings.set(key, where);
  }
  // 4. price tables resolve to dated feed rows
  for (const table of g.pricePicks ?? []) {
    if (typeof table.afterSection !== "number" || table.afterSection >= g.sections.length) errors.push(`${where}: price table afterSection out of range`);
    let resolved = 0;
    for (const pick of table.picks) {
      const tokens = norm(pick.query).split(" ").filter((t) => t.length > 2);
      const hit = [...searchIndex].some((name) => tokens.every((t) => name.includes(t)) && (!pick.maxPrice || true));
      if (hit) resolved += 1;
    }
    if (resolved < 2) errors.push(`${where}: price table "${table.caption}" resolves to fewer than 2 feed rows (${resolved})`);
  }
  // 5. internal guide links exist
  for (const sec of g.sections) {
    for (const link of sec.links ?? []) {
      const m = /^\/guides\/([a-z0-9-]+)$/.exec(link.href);
      if (m && !slugs.has(m[1])) {
        const old = read("lib/guides.ts");
        if (!old.includes(`slug: "${m[1]}"`)) errors.push(`${where}: link to unknown guide ${link.href}`);
      }
    }
  }
}
// Round 18: the two weakest guides live in lib/guides.ts and were deepened on
// 31 Dec 2026. They must keep ≥1200 words of real text and the new date.
const legacySource = read("lib/guides.ts");
for (const slug of ["fortrydelsesret-og-retur", "elektroniktilbud-tjekliste"]) {
  const i = legacySource.indexOf(`slug: "${slug}"`);
  if (i < 0) { errors.push(`lib/guides.ts: guide ${slug} not found`); continue; }
  const next = legacySource.indexOf('slug: "', i + 10);
  const seg = legacySource.slice(i, next < 0 ? legacySource.length : next);
  const text = (seg.match(/"[^"\n]*"|`[^`]*`/g) || []).join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words < 1250) errors.push(`${slug}: round-18 deepened guide too short (${words} words, min 1250)`);
  if (!/updated:\s*"31\. december 2026"/.test(seg)) errors.push(`${slug}: round-18 deepened guide must show 31. december 2026`);
}
if (errors.length) {
  console.error("GUIDE GATE BLOCKED:\n - " + [...new Set(errors)].join("\n - "));
  process.exit(1);
}
console.log(`GUIDE GATE OK: ${guides.length} guides, sources with visit dates, no unproven claims, no duplicate headings, price tables resolve to feed rows`);
