#!/usr/bin/env node
/**
 * Refresh watchdog. WATCHDOG_V1
 *
 * The refresh workflow can only alert when it runs. On 19 Dec 2026 GitHub did
 * not deliver any `schedule` event for it during 04:00-05:59 Copenhagen, so no
 * run existed to fail and no alert was posted. This watchdog runs from the
 * already-scheduled "Security & DNS Monitor" (every 6 h) and checks the
 * committed content/refresh-status.json:
 *   - after 06:00 local: was there a successful read today at/after 04:00?
 *   - after 18:00 local: was there a successful read today at/after 16:00?
 *   - before 06:00 local: was there a successful read yesterday at/after 16:00?
 * If not, it opens ONE issue (label feed-refresh-failure) or comments on the
 * open one, using the workflow's own GITHUB_TOKEN. When the next read exists it
 * comments and closes that issue. It never fails the monitor job: the monitor
 * alerts on website outages, this alerts on missed price reads.
 *
 * Usage: node scripts/refresh-watchdog.mjs [--now ISO] [--status path] [--dry-run]
 * Env: GITHUB_TOKEN (for issue open/close), GITHUB_REPOSITORY, GITHUB_RUN_ID.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function arg(name, fallback = "") {
  const i = process.argv.indexOf(name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const dryRun = process.argv.includes("--dry-run");
const nowDate = new Date(arg("--now", "") || Date.now());
const statusPath = path.resolve(root, arg("--status", "content/refresh-status.json"));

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
  return { day: `${get("year")}-${get("month")}-${get("day")}`, hour: Number(get("hour")) % 24 };
};

const now = local(nowDate);

// Latest window whose end (05:59 / 17:59 local) has passed.
let dueDay = now.day;
let dueHour = 16;
if (now.hour >= 18) {
  dueHour = 16;
} else if (now.hour >= 6) {
  dueHour = 4;
} else {
  const yesterday = local(new Date(nowDate.getTime() - 24 * 3600 * 1000));
  dueDay = yesterday.day;
  dueHour = 16;
}
// The read must have happened at/after the window start on that local day.
// DST-safe inverse lookup of the Copenhagen wall time instead of a fixed UTC offset.
const threshold = (() => {
  const guess = Date.parse(`${dueDay}T${String(dueHour).padStart(2, "0")}:00:00Z`);
  for (const offset of [0, 1, 2, -1, -2]) {
    const t = guess - offset * 3600 * 1000;
    const l = local(new Date(t));
    if (l.day === dueDay && l.hour === dueHour) return t;
  }
  return NaN;
})();

let status = null;
try {
  status = JSON.parse(readFileSync(statusPath, "utf8"));
} catch (error) {
  console.log(`watchdog: cannot read ${statusPath}: ${error.message}`);
}
const last = status?.lastSuccessAt ? Date.parse(status.lastSuccessAt) : NaN;
const ok = Number.isFinite(last) && last >= threshold;
const dueText = `${dueDay} ${String(dueHour).padStart(2, "0")}:00 Europe/Copenhagen`;
console.log(
  `watchdog: now ${now.day} ${now.hour}:xx local, window ${dueText}, lastSuccessAt ${status?.lastSuccessAt ?? "none"} -> ${ok ? "OK" : "MISSED"}`,
);

const label = "feed-refresh-failure";
const token = process.env.GITHUB_TOKEN;
const repo = process.env.GITHUB_REPOSITORY;

async function findOpen() {
  if (!token || !repo) return null;
  const res = await fetch(`https://api.github.com/repos/${repo}/issues?state=open&labels=${label}&per_page=5`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "tilbudjagt-watchdog" },
  });
  if (!res.ok) throw new Error(`list failed ${res.status}`);
  const list = await res.json();
  return list[0] ?? null;
}

async function comment(number, body) {
  const res = await fetch(`https://api.github.com/repos/${repo}/issues/${number}/comments`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "tilbudjagt-watchdog" },
    body: JSON.stringify({ body }),
  });
  if (!res.ok) throw new Error(`comment failed ${res.status}`);
}

async function close(number) {
  const res = await fetch(`https://api.github.com/repos/${repo}/issues/${number}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "tilbudjagt-watchdog" },
    body: JSON.stringify({ state: "closed" }),
  });
  if (!res.ok) throw new Error(`close failed ${res.status}`);
}

async function create(body) {
  const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": "tilbudjagt-watchdog" },
    body: JSON.stringify({ title: "Partner-feed opdatering fejlede (automatisk)", body, labels: [label] }),
  });
  if (!res.ok) throw new Error(`create failed ${res.status}: ${await res.text()}`);
}

if (dryRun) process.exit(0);

if (!token || !repo) {
  console.log("watchdog: GITHUB_TOKEN/GITHUB_REPOSITORY not set; decision only");
  process.exit(0);
}

try {
  const open = await findOpen();
  if (!ok) {
    const body =
      `Automatisk vagthund: den planlagte prisopdatering for vinduet ${dueText} blev ikke gennemført.\n\n` +
      `- Seneste registrerede læsning: ${status?.lastSuccessAt ?? "ukendt"}\n` +
      `- Kontrol: GitHub Actions, workflow "Security & DNS Monitor"\n\n` +
      `Gamle priser vises ikke som aktuelle (de fjernes automatisk efter 48 timer). Ingen AdSense-/betaling-/CMP-indstillinger er ændret.`;
    if (open) await comment(open.number, body);
    else await create(body);
    console.log(`watchdog: ${open ? "commented on" : "opened"} alert issue`);
  } else if (open) {
    await comment(open.number, `✅ Planlagt prisopdatering gennemført igen: seneste læsning ${status.lastSuccessAt}. Lukker denne advarsel.`);
    await close(open.number);
    console.log("watchdog: closed alert issue after recovery");
  }
} catch (error) {
  console.log(`::warning::watchdog could not update the alert issue: ${error.message}`);
}
process.exit(0);
