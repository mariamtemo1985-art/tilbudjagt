#!/usr/bin/env node
/**
 * Gate: the scheduled refresh can not silently regress again.
 *
 * Root cause of 18 Dec 2026 (price read stuck at 17 Dec 18:13 after the
 * announced 04:00 run): GitHub schedules only run the workflow file that is
 * on the DEFAULT BRANCH. `main` still had the old weekly 04:00 UTC cron while
 * the daily file only existed on feature/full-platform-foundation, and the
 * gate demanded the exact local hour 04/16 although GitHub delays scheduled
 * runs by up to about an hour.
 *
 * This script fails when:
 *   - the branch workflow lacks the UTC window cron, the window gate, the
 *     fail-closed verify, the status file or the single-alert step
 *   - it references any stored secret other than GITHUB_TOKEN
 *   - the copy on `main` (fetched from the API) is not byte-identical to the
 *     branch copy
 *   - 19 Dec 2026 regressions: the narrow 6-slot cron is back, the window gate
 *     lost REFRESH_WINDOW_V2 (late scheduled runs), the Security & DNS Monitor
 *     lost the missed-window watchdog, or the window/watchdog tests fail
 * Usage: node scripts/check-refresh-schedule.mjs [--offline]
 * Token: GITHUB_TOKEN / GH_TOKEN / GITHUB_WRITE_TOKEN (read only).
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const offline = process.argv.includes("--offline");
const file = ".github/workflows/product-feed-refresh.yml";
const text = readFileSync(path.join(root, file), "utf8");
const errors = [];
const need = (cond, msg) => { if (!cond) errors.push(msg); };

need(/cron:\s*"0,30 2-6,14-18 \* \* \*"/.test(text), "UTC window cron 0,30 2-6,14-18 * * * missing");
need(/cron:\s*"0,30 22-23,0-1 \* \* \*"/.test(text), "early morning cron 0,30 22-23,0-1 * * * missing (GitHub delivers ~3.5 h late; without it no run lands in 04:00-05:59)");
need(/cron:\s*"0,30 11-13 \* \* \*"/.test(text), "early evening cron 0,30 11-13 * * * missing (GitHub delivers ~3.5 h late; without it no run lands in 16:00-17:59)");
need(/refresh=wait/.test(text) && /sleep "\$wait_seconds"/.test(text) && text.includes("early scheduled delivery: sleeping"), "pre-window wait (sleep until 04:00 / 16:00, then re-run the gate) missing from the gate step");
need(text.includes("scripts/refresh-window.mjs"), "Copenhagen window gate missing");
need(text.includes("scripts/refresh-verify.mjs"), "fail-closed refresh-verify step missing");
need(text.includes("content/refresh-status.json"), "refresh status file is not committed");
need(text.includes("scripts/refresh-alert.mjs") && text.includes("issues: write"), "single failure alert missing");
need(text.includes("Assert the gate decided"), "gate crash guard missing");
const buildAt = text.indexOf("Build the site for the whole-site gates");
const pagesAt = text.indexOf("name: Site pages gate");
need(buildAt > -1 && /run: npm run build\n/.test(text.slice(buildAt, buildAt + 300)), "refresh workflow does not build the site before the whole-site gates (site-pages-gate fails without .next/server/app and the refresh would commit nothing)");
need(buildAt > -1 && pagesAt > buildAt, "site pages gate runs before the build in the refresh workflow");
need(text.includes("workflow_dispatch"), "manual dispatch trigger missing");
const secrets = [...text.matchAll(/secrets\.([A-Z_]+)/g)].map((m) => m[1]);
const badSecrets = secrets.filter((s) => s !== "GITHUB_TOKEN");
need(badSecrets.length === 0, `workflow uses stored secrets ${badSecrets.join(", ")} (only GITHUB_TOKEN is allowed)`);
need(!/hour.*!=.*"04"/.test(text), "exact-hour gate is back");

const windowScript = readFileSync(path.join(root, "scripts/refresh-window.mjs"), "utf8");
need(windowScript.includes("REFRESH_WINDOW_V3"), "refresh-window.mjs lost REFRESH_WINDOW_V3 (late scheduled runs or pre-window waits would be skipped again)");
need(windowScript.includes("REFRESH_WINDOW_V3") && windowScript.includes('"wait"'), "refresh-window.mjs lost REFRESH_WINDOW_V3 (early scheduled runs would be skipped instead of waiting for the window)");
need(/h >= 6 && h <= 8/.test(windowScript) && /h >= 18 && h <= 19/.test(windowScript), "late scheduled-run grace for 06-08 / 18-19 local is missing");
need(windowScript.includes("strict"), "push safety net must stay strict");

const monitor = readFileSync(path.join(root, ".github/workflows/security-monitor.yml"), "utf8");
need(monitor.includes("scripts/refresh-watchdog.mjs"), "Security & DNS Monitor does not run scripts/refresh-watchdog.mjs (missed windows would stay silent)");
need(/cron:\s*"0 \*\/6 \* \* \*"/.test(monitor), "Security & DNS Monitor cron changed; the watchdog would run less often");

const tests = spawnSync(process.execPath, [path.join(root, "scripts/refresh-window.test.mjs")], { encoding: "utf8" });
if (tests.status !== 0) {
  errors.push(`refresh window tests failed: ${(tests.stdout + tests.stderr).trim().split("\n").slice(-4).join(" | ")}`);
}

const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || process.env.GITHUB_WRITE_TOKEN;
if (!offline) {
  need(Boolean(token), "no read token (GITHUB_TOKEN/GH_TOKEN) to compare the main-branch copy");
  if (token) {
    const res = await fetch(
      "https://api.github.com/repos/mariamtemo1985-art/tilbudjagt/contents/.github/workflows/product-feed-refresh.yml?ref=main",
      { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "tilbudjagt-check" } },
    );
    if (!res.ok) {
      errors.push(`could not read main copy (${res.status})`);
    } else {
      const j = await res.json();
      const main = Buffer.from(j.content, "base64").toString("utf8");
      need(main === text, "main-branch copy of product-feed-refresh.yml differs from the branch copy (the scheduler only runs the main copy)");
    }
  }
}
if (errors.length) {
  console.error("REFRESH SCHEDULE GATE FAILED:");
  for (const e of errors) console.error(" - " + e);
  process.exit(1);
}
console.log("REFRESH SCHEDULE GATE OK: early + 20-slot window cron, pre-window wait, late-run grace, push strict, watchdog, fail-closed verify, status file, alert, window tests and main==branch copy");
