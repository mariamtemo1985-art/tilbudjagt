#!/usr/bin/env node
/**
 * Decides whether a scheduled refresh run should do any work.
 *
 * GitHub schedules only the workflow file on the default branch (`main`) and
 * delays scheduled runs by up to about an hour. The old gate compared the
 * exact Copenhagen hour with 04/16 and silently skipped every delayed run;
 * the scheduled refresh therefore never advanced the price-read time.
 *
 * Rules (Europe/Copenhagen local time, DST safe):
 *   - slot "morning": local hour 04 or 05, slot "evening": local hour 16 or 17.
 *     Any other hour, or a manual dispatch that is not inside a window, exits
 *     with code 0 and "refresh=false" (manual runs always refresh).
 *   - If the committed price read (content/deals-meta.json checkedAt) already
 *     happened today after 04:00 (morning) or after 16:00 (evening), the run
 *     is a duplicate for that window and is skipped.
 *
 * Usage: node scripts/refresh-window.mjs --slot <auto|morning|evening|manual> [--meta path]
 * Exit 78 = skip (nothing to do). Exit 0 = refresh. Exit 1 = usage error.
 * Writes refresh= / slot= / reason= to $GITHUB_OUTPUT when set.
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

const now = local(new Date());
let metaCheckedAt = null;
try {
  metaCheckedAt = JSON.parse(readFileSync(metaPath, "utf8")).checkedAt ?? null;
} catch {
  metaCheckedAt = null;
}

function finish(code, refresh, slot, reason) {
  console.log(`refresh=${refresh} slot=${slot} reason=${reason}`);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `refresh=${refresh}\nslot=${slot}\nreason=${reason}\n`);
  }
  process.exit(code);
}

let slot = requested;
if (slot === "auto") {
  if (now.hour === 4 || now.hour === 5) slot = "morning";
  else if (now.hour === 16 || now.hour === 17) slot = "evening";
  else slot = "outside";
}
if (!["morning", "evening", "manual", "outside"].includes(slot)) {
  console.error("Usage: --slot auto|morning|evening|manual");
  process.exit(1);
}
if (slot === "outside") {
  finish(78, "false", slot, `Europe/Copenhagen local hour ${String(now.hour).padStart(2, "0")} is outside the 04-06 / 16-18 windows`);
}

if (slot !== "manual" && metaCheckedAt) {
  const read = local(new Date(metaCheckedAt));
  const minHour = slot === "morning" ? 4 : 16;
  if (read.day === now.day && read.hour >= minHour) {
    finish(78, "false", slot, `already refreshed today at ${metaCheckedAt} (${slot} window)`);
  }
}

finish(0, "true", slot, `refresh window open at ${now.day} ${String(now.hour).padStart(2, "0")}:${String(now.minute).padStart(2, "0")} Europe/Copenhagen`);
