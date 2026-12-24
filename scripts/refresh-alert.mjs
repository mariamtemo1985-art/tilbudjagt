#!/usr/bin/env node
/**
 * One alert per real refresh failure that affects visitors.
 *
 * Runs only after a failed refresh job. Uses the workflow's own GITHUB_TOKEN
 * (issues: write) - no personal access token. If an open issue with the label
 * `feed-refresh-failure` exists, a comment is added to it instead of opening
 * a new issue, so repeated failures produce one visible thread.
 *
 * One alert per window: the comment body carries «Vindue: <YYYY-MM-DD>-<slot>»;
 * a second failure in the same window is suppressed (no duplicates).
 *
 * Usage: node scripts/refresh-alert.mjs [--reason text] [--window 2026-12-24-evening]
 * Env: GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_SERVER_URL
 */
import { alreadyAlerted } from "../lib/store-offers.mjs";

function arg(name, fallback = "") {
  const i = process.argv.indexOf(name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const token = process.env.GITHUB_TOKEN;
const repo = process.env.GITHUB_REPOSITORY;
if (!token || !repo) {
  console.error("GITHUB_TOKEN and GITHUB_REPOSITORY are required");
  process.exit(1);
}
const api = (p, init = {}) =>
  fetch(`https://api.github.com/repos/${repo}${p}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "tilbudjagt-refresh-alert",
      ...(init.headers || {}),
    },
  });

const server = process.env.GITHUB_SERVER_URL || "https://github.com";
const runUrl = process.env.GITHUB_RUN_ID ? `${server}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}` : null;
const reason = arg("--reason", "Partner-feed opdateringen fejlede");
const windowKey =
  arg("--window", "") ||
  (() => {
    const now = new Date();
    const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Copenhagen", hour: "2-digit", hour12: false }).format(now));
    const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen" }).format(now);
    return `${day}-${h < 12 ? "morning" : "evening"}`;
  })();
const windowMarker = `Vindue: ${windowKey}`;
const body =
  `Automatisk opdatering af partner-feed fejlede ${new Date().toISOString()}.\n\n` +
  `- Årsag: ${reason}\n` +
  `- ${windowMarker}\n` +
  (runUrl ? `- Kørsel: ${runUrl}\n` : "") +
  `\nHvis fejlen varer mere end 48 timer, skjuler ugens tilbud automatisk de gamle priser ` +
  `(ingen forældede priser vises som aktuelle). Ingen AdSense-/betaling-/CMP-indstillinger er ændret.`;

const existing = await api("/issues?state=open&labels=feed-refresh-failure&per_page=5");
const list = existing.ok ? await existing.json() : [];
if (list.length > 0) {
  const issue = list[0];
  const comments = await api(`/issues/${issue.number}/comments?per_page=100`);
  const bodies = comments.ok ? (await comments.json()).map((c) => c.body) : [];
  if (alreadyAlerted(bodies, windowKey)) {
    console.log(`Already alerted for window ${windowKey} on issue #${issue.number}; not repeating`);
    process.exit(0);
  }
  const res = await api(`/issues/${issue.number}/comments`, { method: "POST", body: JSON.stringify({ body }) });
  if (!res.ok) throw new Error(`comment failed ${res.status}`);
  console.log(`Commented on existing issue #${issue.number}`);
} else {
  const res = await api("/issues", {
    method: "POST",
    body: JSON.stringify({
      title: "Partner-feed opdatering fejlede (automatisk)",
      body,
      labels: ["feed-refresh-failure"],
    }),
  });
  if (!res.ok) throw new Error(`create failed ${res.status}: ${await res.text()}`);
  const issue = await res.json();
  console.log(`Opened issue #${issue.number}`);
}
