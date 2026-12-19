#!/usr/bin/env node
/**
 * Tests for the Copenhagen refresh window gate (refresh-window.mjs) and the
 * missed-window watchdog (refresh-watchdog.mjs). REFRESH_WINDOW_TESTS_V2
 *
 * Usage: node scripts/refresh-window.test.mjs
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(path.join(tmpdir(), "tj-refresh-window-"));
let failures = 0;
let checks = 0;

function meta(file, checkedAt) {
  const p = path.join(dir, file);
  writeFileSync(p, JSON.stringify({ checkedAt }) + "\n");
  return p;
}

function window(args, expectRefresh) {
  checks++;
  const r = spawnSync(process.execPath, [path.join(root, "scripts/refresh-window.mjs"), ...args], {
    encoding: "utf8",
    env: { ...process.env, GITHUB_OUTPUT: "", EVENT: "" },
  });
  const ok = expectRefresh ? r.status === 0 && /refresh=true/.test(r.stdout) : r.status === 78 && /refresh=false/.test(r.stdout);
  if (!ok) {
    failures++;
    console.error(`FAIL refresh-window ${args.join(" ")}\n  expected refresh=${expectRefresh}\n  exit ${r.status}\n  ${r.stdout.trim()}\n  ${r.stderr.trim()}`);
  }
}

function waitFor(args, minSeconds, maxSeconds) {
  checks++;
  const r = spawnSync(process.execPath, [path.join(root, "scripts/refresh-window.mjs"), ...args], {
    encoding: "utf8",
    env: { ...process.env, GITHUB_OUTPUT: "", EVENT: "" },
  });
  const m = /refresh=wait .*wait_seconds=(\d+)/.exec(r.stdout);
  const ok = r.status === 0 && m && Number(m[1]) >= minSeconds && Number(m[1]) <= maxSeconds;
  if (!ok) {
    failures++;
    console.error(`FAIL refresh-window (wait) ${args.join(" ")}\n  expected refresh=wait ${minSeconds}-${maxSeconds}s\n  exit ${r.status}\n  ${r.stdout.trim()}`);
  }
}

function watchdog(now, statusFile, expectLine) {
  checks++;
  const r = spawnSync(process.execPath, [path.join(root, "scripts/refresh-watchdog.mjs"), "--dry-run", "--now", now, "--status", statusFile], {
    encoding: "utf8",
    env: { ...process.env, GITHUB_TOKEN: "", GITHUB_REPOSITORY: "" },
  });
  if (r.status !== 0 || !r.stdout.includes(expectLine)) {
    failures++;
    console.error(`FAIL watchdog now=${now} expected "${expectLine}"\n  exit ${r.status}\n  ${r.stdout.trim()}\n  ${r.stderr.trim()}`);
  }
}

const stale = meta("stale.json", "2026-12-18T16:40:31Z");
const freshMorning = meta("fresh-morning.json", "2026-12-19T03:30:00Z"); // 04:30 CET
const freshEvening = meta("fresh-evening.json", "2026-12-19T15:30:00Z"); // 16:30 CET
const freshSummer = meta("fresh-summer.json", "2026-07-10T02:30:00Z"); // 04:30 CEST

// Winter (CET = UTC+1)
window(["--now", "2026-12-19T03:05:00Z", "--event", "schedule", "--meta", stale], true); // 04:05 on time
window(["--now", "2026-12-19T06:10:00Z", "--event", "schedule", "--meta", stale], true); // 07:10 delayed (the 18 Dec 19:26Z case)
window(["--now", "2026-12-19T04:20:00Z", "--event", "schedule", "--meta", freshMorning], false); // duplicate
window(["--now", "2026-12-19T09:00:00Z", "--event", "schedule", "--meta", stale], false); // 10:00 too late
window(["--now", "2026-12-19T15:20:00Z", "--event", "schedule", "--meta", freshMorning], true); // 16:20 evening
window(["--now", "2026-12-19T17:30:00Z", "--event", "schedule", "--meta", freshMorning], true); // 18:30 delayed evening
window(["--now", "2026-12-19T16:20:00Z", "--event", "schedule", "--meta", freshEvening], false); // evening duplicate
window(["--now", "2026-12-19T15:20:00Z", "--event", "push", "--meta", freshMorning], true); // push inside window
window(["--now", "2026-12-19T17:30:00Z", "--event", "push", "--meta", freshMorning], false); // push never covers a late scheduled run
window(["--now", "2026-12-19T12:00:00Z", "--event", "workflow_dispatch", "--meta", freshMorning], true); // manual always
// V3: early deliveries wait for the window instead of being skipped.
window(["--now", "2026-12-19T02:20:00Z", "--event", "push", "--meta", freshMorning], false); // push never waits
window(["--now", "2026-12-19T13:30:00Z", "--event", "schedule", "--meta", freshMorning], false); // 14:30 CET, still outside
// Summer (CEST = UTC+2)
window(["--now", "2026-07-10T03:10:00Z", "--event", "schedule", "--meta", stale], true); // 05:10
window(["--now", "2026-07-10T06:20:00Z", "--event", "schedule", "--meta", stale], true); // 08:20 delayed
window(["--now", "2026-07-10T03:40:00Z", "--event", "schedule", "--meta", freshSummer], false); // duplicate

waitFor(["--now", "2026-12-19T14:20:00Z", "--event", "schedule", "--meta", freshMorning], 2390, 2420); // 15:20 CET -> 40 min to 16:00
waitFor(["--now", "2026-12-19T02:20:00Z", "--event", "schedule", "--meta", stale], 2390, 2420); // 03:20 CET -> 40 min to 04:00
waitFor(["--now", "2026-12-19T14:59:00Z", "--event", "schedule", "--meta", freshMorning], 20, 80); // 15:59 CET -> 1 min
// 02:40 CEST is outside the pre-window (03:00 local), so the line above must NOT wait; checked here:
window(["--now", "2026-07-10T00:40:00Z", "--event", "schedule", "--meta", stale], false); // 02:40 CEST outside
window(["--now", "2026-12-19T15:20:00Z", "--event", "workflow_dispatch", "--meta", freshMorning], true); // manual never waits

const statusFile = path.join(dir, "refresh-status.json");
const writeStatus = (at) => writeFileSync(statusFile, JSON.stringify({ lastSuccessAt: at }) + "\n");
writeStatus("2026-12-18T16:40:31Z");
watchdog("2026-12-19T06:20:00Z", statusFile, "MISSED"); // 07:20 CET, no read since yesterday 17:40
writeStatus("2026-12-19T03:30:00Z");
watchdog("2026-12-19T06:20:00Z", statusFile, "OK");
watchdog("2026-12-19T19:30:00Z", statusFile, "MISSED"); // 20:30 CET, evening missing
writeStatus("2026-12-19T15:40:00Z");
watchdog("2026-12-19T19:30:00Z", statusFile, "OK");
writeStatus("2026-12-18T15:30:00Z");
watchdog("2026-12-19T02:00:00Z", statusFile, "OK"); // 03:00 CET, yesterday evening done
writeStatus("2026-12-18T10:00:00Z");
watchdog("2026-12-19T02:00:00Z", statusFile, "MISSED"); // yesterday evening missing
writeStatus("2026-07-10T03:00:00Z"); // 05:00 CEST
watchdog("2026-07-10T05:00:00Z", statusFile, "OK"); // 07:00 CEST in summer

if (failures) {
  console.error(`REFRESH WINDOW TESTS FAILED: ${failures}/${checks}`);
  process.exit(1);
}
console.log(`REFRESH WINDOW TESTS OK: ${checks} cases (on-time, delayed, duplicate, pre-window wait, push strict, manual, DST, watchdog)`);
