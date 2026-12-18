#!/usr/bin/env node
/**
 * Writes content/refresh-status.json: the last scheduled refresh that actually
 * published new price data. Run only after refresh-verify.mjs passed, so the
 * file never records a run that changed nothing.
 *
 * Usage: node scripts/refresh-status.mjs --slot morning|evening|manual \
 *          [--source schedule|workflow_dispatch]
 * Reads GITHUB_RUN_ID, GITHUB_SERVER_URL, GITHUB_REPOSITORY from the runner.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function arg(name, fallback = "") {
  const i = process.argv.indexOf(name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const deals = JSON.parse(readFileSync(path.join(root, "content/deals-meta.json"), "utf8"));
const products = JSON.parse(readFileSync(path.join(root, "content/products-meta.json"), "utf8"));
const server = process.env.GITHUB_SERVER_URL || "https://github.com";
const repo = process.env.GITHUB_REPOSITORY || "mariamtemo1985-art/tilbudjagt";
const runId = process.env.GITHUB_RUN_ID || "";
const status = {
  lastSuccessAt: deals.checkedAt,
  slot: arg("--slot", "manual"),
  source: arg("--source", "workflow_dispatch"),
  runUrl: runId ? `${server}/${repo}/actions/runs/${runId}` : null,
  priceRead: {
    deals: deals.checkedAt,
    products: products.updatedAt ?? products.checkedAt ?? null,
  },
  dealsTotal: deals.total ?? null,
  dealStores: Object.keys(deals.stores ?? {}).length,
};
writeFileSync(path.join(root, "content/refresh-status.json"), JSON.stringify(status, null, 2) + "\n");
console.log(`refresh-status.json: ${status.lastSuccessAt} (${status.slot}, ${status.source})`);
