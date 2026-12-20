#!/usr/bin/env node
/**
 * Decides whether a refresh run should do any work. REFRESH_WINDOW_V4
 *
 * Evidence from the GitHub log on 19 Dec 2026 (workflow "Product Feed Refresh"):
 *   - the only `schedule` run delivered after the window cron reached main was
 *     18 Dec 19:26Z for the 16:00Z slot: 3 h 26 min late, i.e. local 20:26.
 *     The old gate looked at the run's own local hour (16/17), said
 *     "outside the window" and skipped it;
 *   - no `schedule` run was delivered at all for 02:00Z / 03:00Z / 04:00Z on
 *     19 Dec, while the other scheduled workflow on main ran at 02:52Z.
 * GitHub documents that scheduled runs can be delayed during load, so a gate
 * that only accepts the exact on-time hour turns every delay into a missed
 * refresh.
 *
 * Rules:
 *   - event `schedule`: a run at local 04-05 is the morning window, 16-17 the
 *     evening window. A delayed run at local 06-08 still serves that morning,
 *     and 18-19 still serves that evening (honest stamp = real read time).
 *     Anything else is outside.
 *   - event `push` (safety net): strict local 04-05 / 16-17 only, so a push
 *     can never stand in for a delayed scheduled run.
 *   - event `workflow_dispatch` (manual): always refresh and is recorded as
 *     `manual`, never as a scheduled success.
 *   - Duplicate: if the committed read already happened today at/after the
 *     window start (04:00 or 16:00 local), the run is skipped.
 *
 * V3 evidence (19 Dec 2026, GitHub log): every `schedule` delivery to this
 * repository arrived about 3 h 25 min after its cron slot (18 Dec 16:00Z slot
 * -> 19:26Z; 19 Dec 07:30Z slot -> 10:55Z), so no slot could ever land inside
 * 16:00-17:59. Fix: extra early slots (22:00-01:30Z and 11:00-13:30Z) whose
 * delayed deliveries land in the window, and a `wait` decision: a scheduled
 * run that arrives during local 03:00-03:59 or 15:00-15:59 waits until the
 * window opens (04:00 / 16:00) and then refreshes. The stamp stays the real
 * read time; nothing is back-dated.
 *
 * V4 evidence (20 Dec 2026, GitHub log): with 24 UTC cron slots, GitHub
 * delivered only 4 `schedule` events for this workflow in 24 h (21:34Z and
 * 00:40Z on 19 Dec, 10:55Z and 18:03Z), 10 min - 4 h 33 min late, and none at
 * all between 00:40Z and 06:08Z on 20 Dec, so the morning window had no run.
 * GitHub documents that `schedule` events are delayed under load and that
 * queued events can be dropped. V4:
 *   - event `workflow_run` (the 6-hourly "Security & DNS Monitor", which has
 *     been delivered 3-4 times a day with 2.5-5.7 h delay) counts as a
 *     scheduled trigger, so there are two independent GitHub schedulers;
 *   - crons use off-the-hour minutes (GitHub: high load at the start of every
 *     hour);
 *   - a scheduled trigger up to LEAD_MAX before a window waits for it and
 *     then refreshes (dedupe against the TARGET day), so a delayed trigger
 *     never turns into a missed window;
 *   - push stays strict; workflow_dispatch stays manual.
 *
 * Usage: node scripts/refresh-window.mjs --slot <auto|morning|evening|manual> \
 *          [--meta path] [--event schedule|push|workflow_dispatch] [--now ISO]
 * Exit 78 = skip (nothing to do). Exit 0 = refresh or wait. Exit 1 = usage error.
 * Writes refresh= / slot= / reason= / scheduled_window= / wait_seconds= to
 * $GITHUB_OUTPUT. refresh=wait means: sleep wait_seconds, run the gate again.
 */
import { readFileSync, appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function arg(name, fallback = "") {
  const i = process.argv.indexOf(name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const requested = arg("--slot", "auto");
const event = arg("--event", process.env.EVENT || process.env.GITHUB_EVENT_NAME || "schedule");
const nowInput = arg("--now", process.env.REFRESH_NOW || "");
const metaPath = path.resolve(root, arg("--meta", "content/deals-meta.json"));

const local = (date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Copenhagen",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    day: `${get("year")}-${get("month")}-${get("day")}`,
    hour: Number(get("hour")) % 24,
    minute: Number(get("minute")),
  };
};

const nowDate = nowInput ? new Date(nowInput) : new Date();
if (Number.isNaN(nowDate.getTime())) {
  console.error(`--now is not a date: ${nowInput}`);
  process.exit(1);
}
const now = local(nowDate);
const hhmm = (t) => `${String(t.hour).padStart(2, "0")}:${String(t.minute).padStart(2, "0")}`;

let metaCheckedAt = null;
try {
  metaCheckedAt = JSON.parse(readFileSync(metaPath, "utf8")).checkedAt ?? null;
} catch {
  metaCheckedAt = null;
}

function finish(code, refresh, slot, reason, scheduledWindow = "none", waitSeconds = 0) {
  console.log(`refresh=${refresh} slot=${slot} scheduled_window=${scheduledWindow} wait_seconds=${waitSeconds} reason=${reason}`);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `refresh=${refresh}\nslot=${slot}\nscheduled_window=${scheduledWindow}\nwait_seconds=${waitSeconds}\nreason=${reason}\n`,
    );
  }
  process.exit(code);
}

if (!["auto", "morning", "evening", "manual"].includes(requested)) {
  console.error("Usage: --slot auto|morning|evening|manual");
  process.exit(1);
}

const strict = event === "push";
const manual = requested === "manual" || event === "workflow_dispatch";
// GitHub `schedule` plus the monitor-triggered `workflow_run` are automated
// triggers; only those may wait for a window or use the late-run grace.
const scheduledLike = event === "schedule" || event === "workflow_run";
const LEAD_MAX = 5.5 * 3600; // job timeout 350 min leaves room for build + push

// DST-safe epoch of a Copenhagen wall time (same inverse lookup as the watchdog).
function localEpoch(day, hour) {
  const guess = Date.parse(`${day}T${String(hour).padStart(2, "0")}:00:00Z`);
  for (const offset of [0, 1, 2, -1, -2]) {
    const t = guess - offset * 3600 * 1000;
    const l = local(new Date(t));
    if (l.day === day && l.hour === hour) return t;
  }
  return NaN;
}
const addDays = (day, n) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

let slot = manual ? "manual" : requested;
let scheduledWindow = "none";
let preWindow = null;
let targetDay = now.day;
if (slot === "auto") {
  const h = now.hour;
  if (h === 4 || h === 5) slot = "morning";
  else if (h === 16 || h === 17) slot = "evening";
  else if (!strict && h >= 6 && h <= 8) slot = "morning";
  else if (!strict && h >= 18 && h <= 19) slot = "evening";
  else slot = "outside";
}
if (slot === "outside" && scheduledLike && !manual) {
  // The nearest window start that is at most LEAD_MAX away. A trigger at
  // 22:30 local targets the NEXT day's morning; dedupe then checks that day.
  const candidates = [
    { name: "morning", hour: 4, day: now.day },
    { name: "evening", hour: 16, day: now.day },
    { name: "morning", hour: 4, day: addDays(now.day, 1) },
  ]
    .map((c) => ({ ...c, start: localEpoch(c.day, c.hour) }))
    .filter((c) => c.start > nowDate.getTime() && c.start - nowDate.getTime() <= LEAD_MAX * 1000)
    .sort((a, b) => a.start - b.start);
  if (candidates.length) {
    const c = candidates[0];
    slot = c.name;
    preWindow = c.start;
    targetDay = c.day;
  }
}
if (slot === "morning") scheduledWindow = "morning";
if (slot === "evening") scheduledWindow = "evening";

if (slot === "outside") {
  finish(
    78,
    "false",
    slot,
    `${event} run at Europe/Copenhagen ${now.day} ${hhmm(now)} is outside the 04-06 / 16-18 windows${strict ? " (push safety net is strict)" : " and beyond the late-run grace"}`,
  );
}

if (!manual && metaCheckedAt) {
  const read = local(new Date(metaCheckedAt));
  const minHour = slot === "morning" ? 4 : 16;
  if (read.day === targetDay && read.hour >= minHour) {
    finish(78, "false", slot, `already refreshed ${targetDay} at ${metaCheckedAt} (${slot} window)`);
  }
}

if (preWindow !== null) {
  // A scheduled run delivered before the window: wait until it opens, then
  // refresh. The 20 s buffer avoids a second "wait" from clock skew.
  // 20 s buffer avoids a second "wait" from clock skew.
  const waitSeconds = Math.round((preWindow - nowDate.getTime()) / 1000) + 20;
  finish(
    0,
    "wait",
    slot,
    `scheduled run at ${now.day} ${hhmm(now)} arrived before the ${slot} window; waiting ${waitSeconds}s until ${targetDay} ${slot === "morning" ? "04" : "16"}:00 Europe/Copenhagen [${event}]`,
    slot,
    waitSeconds,
  );
}

const late = slot === "morning" ? now.hour > 5 : slot === "evening" ? now.hour > 17 : false;
finish(
  0,
  "true",
  slot,
  `${slot} window open at ${now.day} ${hhmm(now)} Europe/Copenhagen${late ? " (delayed scheduled run, accepted)" : ""} [${event}]`,
  scheduledWindow,
);
