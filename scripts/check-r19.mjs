#!/usr/bin/env node
/**
 * Round 19 gate (31 Dec 2026, second external review):
 *
 * 1. Privacy and cookie texts describe the real AdSense/CMP status:
 *    AdSense is registered only (no ad code in the build), and the pages say
 *    so; present-tense claims that ads are active are rejected. When ad code
 *    does appear in the build, the pages must stop saying «ikke aktiveret
 *    endnu» — so the text and the code can never drift apart again.
 * 2. Affiliate links: the runtime guard (public/js/affiliate-guard.js) is on
 *    every page, the direct-link map is current and never points at a network
 *    host, and the texts say that partner links open directly without
 *    tracking until marketing consent. (Browser proof: check-visual-r18.)
 * 3. tj_consent cookie: Secure on HTTPS in both cookie writers, and no other
 *    writer can set tj_consent without the same rule. (Live/HTTPS proof:
 *    check-visual-r18.)
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");
const problems = [];
const fail = (msg) => problems.push(msg);

// ---------- 1. Honest AdSense / CMP text ----------
const privacy = read("public/privacy.html");
const cookies = read("public/cookies.html");
const FORBIDDEN = [
  [privacy, "privacy", /Vi bruger Google AdSense/],
  [privacy, "privacy", /som annonceudbyder/],
  [privacy, "privacy", /I EØS og Storbritannien indhentes gyldigt samtykke gennem/],
  [cookies, "cookies", /Aktiveres sammen med Google AdSense/],
];
for (const [text, where, re] of FORBIDDEN) if (re.test(text)) fail(`${where}: present-tense AdSense claim «${re.source}»`);
const REQUIRED = [
  [privacy, "privacy", /Google AdSense er ikke aktiveret endnu/],
  [privacy, "privacy", /certificeret CMP \(IAB TCF v2\.2\)/],
  [privacy, "privacy", /Uden samtykke viser Google højst ikke-personlige annoncer/],
  [privacy, "privacy", /Uden dit samtykke til markedsføring åbner vi ingen partnerlinks/],
  [cookies, "cookies", /Google AdSense er ikke aktiveret endnu/],
  [cookies, "cookies", /partnerlinks som direkte links uden sporing/],
];
for (const [text, where, re] of REQUIRED) if (!re.test(text)) fail(`${where}: honest status sentence missing (${re.source})`);

// Built pages: does any ad code exist? (AdSlot only renders with the AdSense
// env + CMP ready; the gate reads the build, so flipping ads on without the
// text update fails.)
let adCode = false;
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (/\.html$/.test(name)) {
      const s = readFileSync(p, "utf8");
      if (/data-ad-slot="|src="[^"]*pagead2\.googlesyndication\.com|<ins[^>]*class="adsbygoogle"/.test(s)) adCode = true;
    }
    if (adCode) return;
  }
};
try { walk(join(root, ".next/server/app")); } catch { fail(".next/server/app missing: run npm run build first"); }
if (adCode) {
  if (/ikke aktiveret endnu/.test(privacy) || /ikke aktiveret endnu/.test(cookies)) fail("ad code found in the build but privacy/cookies still say «Google AdSense er ikke aktiveret endnu» — update the texts with the activation");
} else {
  for (const f of ["public/privacy.html", "public/cookies.html"]) {
    const s = read(f);
    if (/google-adsense-account/.test(s) && !/ikke aktiveret endnu/.test(s)) fail(`${f}: AdSense account meta without the honest «ikke aktiveret endnu» text`);
  }
}

// ---------- 2. Affiliate direct-link guard ----------
const guard = read("public/js/affiliate-guard.js");
for (const [re, what] of [
  [/affiliate-direct\.json/, "direct-link map fetch"],
  [/desturl/, "desturl decoding"],
  [/htmlurl/, "htmlurl decoding"],
  [/Direkte link/, "Direkte link label"],
  [/preventDefault/, "click blocking"],
  [/MutationObserver/, "re-rendered link handling"],
  [/tilbudjagt:consentchange/, "consent change handling"],
]) if (!re.test(guard)) fail(`affiliate-guard.js: ${what} missing`);
if (guard.length < 5000) fail(`affiliate-guard.js: only ${guard.length} bytes — the guard looks gutted`);
if (!read("app/layout.tsx").includes('<script src="/js/affiliate-guard.js" defer />')) fail("app/layout.tsx: affiliate guard script not loaded");
for (const f of readdirSync(join(root, "public")).filter((n) => n.endsWith(".html"))) {
  const s = read(`public/${f}`);
  if (s.includes("/js/consent-static.js") && !s.includes('/js/affiliate-guard.js')) fail(`public/${f}: affiliate guard script not loaded`);
}
const mapCheck = spawnSync(process.execPath, [join(root, "scripts/build-affiliate-direct.mjs"), "--check"], { cwd: root, encoding: "utf8" });
if (mapCheck.status !== 0) fail(`affiliate-direct.json: ${(mapCheck.stderr || mapCheck.stdout).trim()}`);
else {
  const map = JSON.parse(read("public/data/affiliate-direct.json"));
  const NET = /(^|\.)(partner-ads\.com|awin1\.com|adtraction\.com)$/i;
  for (const [k, v] of Object.entries(map.links)) {
    let host = "";
    try { host = new URL(v).hostname; } catch { fail(`map: bad direct URL for ${k}: ${v}`); continue; }
    if (NET.test(host)) fail(`map: direct URL for ${k} still points at a network host (${v})`);
    if (!/^https:\/\//.test(v)) fail(`map: direct URL for ${k} is not https (${v})`);
  }
  for (const [id, v] of Object.entries(map.banners)) if (!/^https:\/\//.test(v)) fail(`map: banner ${id} direct URL is not https (${v})`);
}

// ---------- 3. tj_consent Secure on HTTPS ----------
const SECURE_RULE = /location\.protocol === "https:" \? "; Secure" : ""/;
for (const [file, s] of [["lib/consent.ts", read("lib/consent.ts")], ["public/js/consent-static.js", read("public/js/consent-static.js")]]) {
  if (!SECURE_RULE.test(s)) fail(`${file}: tj_consent writer without the «Secure on HTTPS» rule`);
  if (!/tj_consent=.*Secure|Secure.*tj_consent/s.test(s)) fail(`${file}: Secure flag not appended to the tj_consent cookie string`);
}
const WRITERS = [];
const scan = (dir) => {
  for (const name of readdirSync(dir)) {
    if (["node_modules", ".next", ".git", "out"].includes(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) { scan(p); continue; }
    if (!/\.(ts|tsx|js|mjs|jsx|html)$/.test(name) || st.size > 2_000_000) continue;
    const s = readFileSync(p, "utf8");
    if (/document\.cookie\s*=|document\.cookie\s*\+=/.test(s) && /tj_consent/.test(s)) WRITERS.push(relative(root, p));
  }
};
for (const d of ["app", "components", "lib", "public/js"]) scan(join(root, d));
for (const w of WRITERS) if (!["lib/consent.ts", "public/js/consent-static.js"].includes(w)) fail(`${w}: another tj_consent cookie writer outside the Secure rule`);

if (problems.length) {
  console.error(`FAIL: round-19 static gate found ${problems.length} problem(s):`);
  for (const p of problems) console.error(" - " + p);
  process.exit(1);
}
console.log(`ROUND 19 STATIC GATE OK: honest AdSense/CMP text (ad code ${adCode ? "present" : "absent"}), affiliate guard on layout + ${readdirSync(join(root, "public")).filter((n) => n.endsWith(".html")).length} static pages, direct map current, tj_consent Secure writers ${WRITERS.join(" + ")}`);
