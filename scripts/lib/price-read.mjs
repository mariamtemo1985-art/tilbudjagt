/**
 * One price-read time for a whole refresh (round 21).
 *
 * Before this, import-partner-feeds.mjs, build-price-search-index.mjs and
 * build-deals-from-feeds.mjs each stamped their own `new Date()`. A run that
 * crossed a minute boundary printed «kl. 16.00» in the guide tables and
 * «kl. 16.01» on the deal cards (31 Dec 2026, 15:00:33Z vs 15:01:00Z).
 *
 * Both refresh workflows set TJ_PRICE_READ once before the scripts run, and
 * every script uses it, so guide tables, search index, deals and meta carry
 * the same minute. Outside the workflows (local builds, tests) the real clock
 * is used. An invalid value fails loudly instead of being ignored.
 */
export function priceReadAt() {
  const env = String(process.env.TJ_PRICE_READ || "").trim();
  if (!env) return new Date().toISOString();
  const ms = Date.parse(env);
  if (!Number.isFinite(ms) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(env)) {
    throw new Error(`TJ_PRICE_READ must be an ISO UTC instant like 2027-01-01T15:00:00.000Z, got «${env}»`);
  }
  return new Date(ms).toISOString();
}
