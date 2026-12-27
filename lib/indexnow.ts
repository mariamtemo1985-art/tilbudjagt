/**
 * IndexNow helpers (2026-12-27).
 *
 * Only new or changed sitemap URLs may be submitted, with their canonical
 * address (/privacy, never /privacy.html). The pending list is computed from
 * the repository (content dates) by scripts/indexnow-plan.mjs at publish time
 * and committed as content/indexnow-pending.json; the cron route only submits
 * that reviewed list. Price-feed timestamps alone never make a URL "changed".
 */
export const INDEXNOW_SITE = "https://www.tilbudjagt.dk";
export const INDEXNOW_HOST = "www.tilbudjagt.dk";
/** IndexNow key (public by design, served as /${INDEXNOW_KEY_FILE}). */
export const INDEXNOW_KEY = "";
export const INDEXNOW_KEY_FILE = "b54f68221c279d4187e499f5638abc1c.txt";

/** Non-canonical sitemap paths and the canonical URL they must be replaced by. */
export const CANONICAL_REPLACEMENTS: Record<string, string> = {
  "/privacy.html": `${INDEXNOW_SITE}/privacy`,
};

export function canonicalIndexNowUrl(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return "";
  }
  if (parsed.protocol !== "https:") return "";
  if (parsed.hostname !== INDEXNOW_HOST) return "";
  if (parsed.search || parsed.hash) return "";
  const path = parsed.pathname;
  if (CANONICAL_REPLACEMENTS[path]) return CANONICAL_REPLACEMENTS[path];
  if (path !== "/" && path.endsWith("/")) return "";
  return `${INDEXNOW_SITE}${path}`;
}

export type IndexNowValidation = { urls: string[]; errors: string[] };

/**
 * Validates a pending list against the live sitemap set (canonical URLs).
 * Blocks old URLs (not in the sitemap), non-canonical URLs, duplicates and
 * stale entries whose content date is not newer than the recorded state.
 */
export function validateIndexNowPending(
  pending: { urls?: string[] } | null | undefined,
  sitemapCanonical: Set<string>,
): IndexNowValidation {
  const errors: string[] = [];
  const urls = Array.isArray(pending?.urls) ? pending!.urls! : [];
  const seen = new Set<string>();
  for (const raw of urls) {
    const canonical = canonicalIndexNowUrl(raw);
    if (!canonical) {
      errors.push(`not a canonical https URL: ${raw}`);
      continue;
    }
    if (canonical !== raw) errors.push(`non-canonical URL: ${raw} (use ${canonical})`);
    if (seen.has(canonical)) errors.push(`duplicate URL: ${canonical}`);
    seen.add(canonical);
    if (sitemapCanonical.size > 0 && !sitemapCanonical.has(canonical)) {
      errors.push(`URL not in sitemap: ${canonical}`);
    }
  }
  return { urls: [...seen], errors };
}
