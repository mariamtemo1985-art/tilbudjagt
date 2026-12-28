#!/usr/bin/env node
/**
 * Gate (2026-12-27, baseline renewed 2026-12-28): "Indeklima om vinteren" is
 * published as of fd7f76a's successor (the deeper edit with «Mål og log selv»,
 * published 28 Dec 2026 with explicit owner approval). The committed guides
 * file must keep exactly this published version of that guide; any further
 * edit needs Mariam's explicit approval and a new baseline
 * (content/indeklima-published.sha1).
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SLUG = "indeklima-om-vinteren-paa-budget";
const expected = readFileSync(path.join(root, "content/indeklima-published.sha1"), "utf8").trim();
const raw = execFileSync("git", ["show", "HEAD:content/guides-2026-q4.json"], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const entry = JSON.parse(raw).find((g) => g.slug === SLUG);
if (!entry) { console.error("INDEPENDENT CHECK FAIL: Indeklima guide missing from HEAD"); process.exit(1); }
const actual = createHash("sha1").update(JSON.stringify(entry)).digest("hex");
if (actual !== expected) {
  console.error(`INDEPENDENT CHECK FAIL: the committed Indeklima guide (${entry.updated}) differs from the last published version.`);
  console.error("Do not commit/deploy the saved local edit without approval; deploy the published version and keep the edit locally.");
  process.exit(1);
}
console.log(`Indeklima guard OK: committed version is the published one (${entry.updated}).`);
