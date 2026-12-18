import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * How many stores the product-price search actually covers: only stores with
 * a live merchant feed in content/price-search.json. Read at build/request
 * time so the number on /butikker never drifts from the search data.
 */
export function getFeedStoreCount(): number {
  try {
    const raw = readFileSync(join(process.cwd(), "content", "price-search.json"), "utf8");
    const index = JSON.parse(raw) as { stores?: Record<string, string> };
    return Object.keys(index.stores || {}).length;
  } catch {
    return 0;
  }
}
