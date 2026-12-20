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

// V4 (20 Dec 2026): GitHub delivered only ~4 schedule events/day regardless of
// the 24 slots and dropped them all between 00:40Z and 06:08Z on 20 Dec.
need(/cron:\s*"7,37 3-4,10-16 \* \* \*"/.test(text), "UTC window cron 7,37 3-4,10-16 * * * missing (in-window and lead slots with off-the-hour minutes)");
need(/cron:\s*"37 9,21-23,0-2 \* \* \*"/.test(text), "lead cron 37 9,21-23,0-2 * * * missing (without it a delayed delivery has nothing to wait on)");
need(!/cron:\s*"0[, ][^"]*\* \* \*"/.test(text), "a cron slot sits at minute 0 (GitHub: high load at the start of every hour)");
need(/workflow_run:\s*\n\s*workflows: \["Security & DNS Monitor"\]\s*\n\s*types: \[completed\]/.test(text), "workflow_run trigger from the Security & DNS Monitor missing (second, independent scheduler)");
need(/timeout-minutes: 350\b/.test(text), "refresh job timeout is not 350 min (5.5 h lead-wait plus build must fit under GitHub's 6 h limit)");
need(text.includes('wait_seconds" -gt 19820'), "gate wait cap for the 5.5 h lead missing");
need(text.includes("scheduled:security-monitor"), "refresh status does not record the monitor-triggered scheduled run as scheduled:security-monitor");
need(text.includes("+HEAD:feature/full-platform-foundation") && text.includes("--force-with-lease=feature/full-platform-foundation"), "refresh commit no longer mirrors main onto feature/full-platform-foundation (Vercel served the old stamp on 20 Dec 2026 because the plain push failed silently)");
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
need(windowScript.includes("REFRESH_WINDOW_V4"), "refresh-window.mjs lost REFRESH_WINDOW_V4 (late scheduled runs or lead-waits would be skipped again)");
need(windowScript.includes("REFRESH_WINDOW_V4") && windowScript.includes('"wait"') && windowScript.includes("LEAD_MAX"), "refresh-window.mjs lost REFRESH_WINDOW_V4 (lead-waits would be skipped instead of waiting for the window)");
need(/event === "schedule" \|\| event === "workflow_run"/.test(windowScript), "refresh-window.mjs no longer treats the monitor-triggered workflow_run as a scheduled trigger");
need(/read\.day === targetDay/.test(windowScript), "duplicate check does not use the target window day (an evening trigger would cancel the next morning)");
need(/h >= 6 && h <= 8/.test(windowScript) && /h >= 18 && h <= 19/.test(windowScript), "late scheduled-run grace for 06-08 / 18-19 local is missing");
need(windowScript.includes("strict"), "push safety net must stay strict");

const monitor = readFileSync(path.join(root, ".github/workflows/security-monitor.yml"), "utf8");
need(monitor.includes("scripts/refresh-watchdog.mjs"), "Security & DNS Monitor does not run scripts/refresh-watchdog.mjs (missed windows would stay silent)");
need(/cron:\s*"17 \*\/6 \* \* \*"/.test(monitor), "Security & DNS Monitor cron is not 17 */6 (off-the-hour, 4 deliveries/day for the watchdog and the refresh trigger)");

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
console.log("REFRESH SCHEDULE GATE OK: V4 off-hour window + lead crons, monitor workflow_run trigger, 5.5 h lead-wait with job timeout 350, target-day dedupe, late-run grace, push strict, watchdog, fail-closed verify, status file, alert, window tests and main==branch copy");
