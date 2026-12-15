#!/usr/bin/env node
/**
 * Fail the workflow when the coupon verification date is older than 7 days.
 * This never invents a new checkedAt; it only reports the real one.
 */
import { appendFile, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const meta = JSON.parse(await readFile(resolve(root, "content/coupons-meta.json"), "utf8"));
const checked = new Date(meta.checkedAt);
const ageDays = (Date.now() - checked.getTime()) / 86_400_000;
const ok = Number.isFinite(ageDays) && ageDays >= 0 && ageDays <= 7;
const line = `Coupon freshness: expected ≤7 days / actual ${ageDays.toFixed(2)} days (checkedAt ${meta.checkedAt})`;

console.log(line);
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(
    process.env.GITHUB_STEP_SUMMARY,
    `\n### Coupon freshness\n\n- ${ok ? "OK" : "FAIL"}: ${line}\n- This check does not change coupons-meta.json. Verify the codes manually before updating the date.\n`,
  );
}
if (!ok) {
  console.error("Coupon data is stale. Verify the codes, update content/coupons-meta.json, and rerun.");
  process.exitCode = 1;
}
