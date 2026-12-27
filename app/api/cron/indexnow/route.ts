import productsMeta from "@/content/products-meta.json";
import pendingFile from "@/content/indexnow-pending.json";
import { runAdSenseGuard, sendAdSenseGuardAlert } from "@/lib/adsense-guard";
import {
  INDEXNOW_HOST,
  INDEXNOW_KEY,
  INDEXNOW_KEY_FILE,
  INDEXNOW_SITE,
  canonicalIndexNowUrl,
  validateIndexNowPending,
} from "@/lib/indexnow";

/**
 * Daily cron (07:00 Copenhagen, see vercel.json).
 *
 * Since 2026-12-27 IndexNow is told only about URLs that are new or whose
 * editorial content changed. The list lives in content/indexnow-pending.json
 * and is regenerated at publish time by scripts/indexnow-plan.mjs from the
 * sitemap and Git content dates. The price-feed schedule is not touched: a
 * scheduled price refresh never adds URLs here.
 *
 * This deployment's own sitemap is read only to re-validate the pending list:
 * every URL must be in the sitemap, canonical (e.g. /privacy, not
 * /privacy.html) and unique. Anything else is dropped and reported instead of
 * being sent. ?dry=1 returns the payload without any network POST.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const INDEXNOW_ENDPOINT = process.env.INDEXNOW_ENDPOINT || "https://api.indexnow.org/indexnow";
const SUPABASE_KEEPALIVE_QUERIES = 5;
const INDEXNOW_SEND_WINDOW_H = 26;

function isoDate(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

async function pingSupabase(): Promise<{ configured: boolean; statuses: number[] }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { configured: false, statuses: [] };
  const endpoint = `${url.replace(/\/+$/, "")}/rest/v1/stores?select=id&limit=1`;
  const statuses: number[] = [];
  for (let i = 0; i < SUPABASE_KEEPALIVE_QUERIES; i += 1) {
    try {
      const response = await fetch(endpoint, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(8000),
        cache: "no-store",
      });
      statuses.push(response.status);
      await response.text();
    } catch {
      statuses.push(0);
    }
  }
  return { configured: true, statuses };
}

async function sitemapCanonicalSet(origin: string): Promise<Set<string>> {
  const set = new Set<string>();
  try {
    const response = await fetch(`${origin}/sitemap.xml`, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return set;
    const xml = await response.text();
    for (const match of xml.matchAll(/<loc>(.*?)<\/loc>/g)) {
      const canonical = canonicalIndexNowUrl(match[1].replace(/&amp;/g, "&"));
      if (canonical) set.add(canonical);
    }
  } catch (error) {
    console.error("Sitemap read for IndexNow failed:", error instanceof Error ? error.message : String(error));
  }
  return set;
}

export async function GET(request: Request) {
  const expected = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") || "";
  if (!expected || auth !== `Bearer ${expected}`) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const dryRun = url.searchParams.get("dry") === "1";
  const sitemap = await sitemapCanonicalSet(url.origin);
  const validation = validateIndexNowPending(pendingFile, sitemap);
  const urlList = validation.urls;
  // The cron runs daily, but the pending list belongs to one publish. It is
  // sent only in the first scheduled run after the list was generated (26 h
  // window, so exactly one 07:00 run qualifies and a failed run can retry
  // once). Later runs of the same deployment send nothing instead of
  // repeating the same URLs every day.
  const generatedAt = Date.parse(String((pendingFile as { generatedAt?: string }).generatedAt ?? ""));
  const ageMs = Date.now() - generatedAt;
  const withinSendWindow = Number.isFinite(ageMs) && ageMs >= 0 && ageMs < INDEXNOW_SEND_WINDOW_H * 3600 * 1000;

  if (dryRun) {
    return Response.json({
      ok: validation.errors.length === 0,
      dryRun: true,
      sitemapUrls: sitemap.size,
      submitted: urlList.length,
      urls: urlList,
      wouldSend: withinSendWindow && validation.errors.length === 0 && urlList.length > 0,
      pendingGeneratedAt: Number.isFinite(generatedAt) ? new Date(generatedAt).toISOString() : null,
      sendWindowHours: INDEXNOW_SEND_WINDOW_H,
      errors: validation.errors,
      endpoint: INDEXNOW_ENDPOINT,
      keyFile: INDEXNOW_KEY_FILE,
    });
  }

  if (validation.errors.length > 0) {
    console.error("IndexNow pending list rejected:", validation.errors.join(" | "));
  }

  const skipReason = validation.errors.length > 0
    ? "pending list rejected by the sitemap/canonical gate"
    : !withinSendWindow
      ? "outside the post-publish window; this list was already sent or is too old"
      : "";
  if (skipReason) console.log(`IndexNow skipped: ${skipReason}`);

  let indexNowStatus = 0;
  if (!skipReason && urlList.length > 0) {
    try {
      const response = await fetch(INDEXNOW_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host: INDEXNOW_HOST,
          key: INDEXNOW_KEY,
          keyLocation: `${INDEXNOW_SITE}/${INDEXNOW_KEY_FILE}`,
          urlList,
        }),
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      });
      indexNowStatus = response.status;
    } catch (error) {
      console.error("IndexNow request failed:", error instanceof Error ? error.message : String(error));
    }
  }

  const supabase = await pingSupabase();
  const guard = await runAdSenseGuard();
  if (!guard.ok) console.error("AdSense guard failures:", guard.failures.join(" | "));
  let alertSent = false;
  if (guard.criticalFailures.length > 0) alertSent = await sendAdSenseGuardAlert(guard);

  return Response.json({
    sent: !skipReason && urlList.length > 0 && indexNowStatus >= 200 && indexNowStatus < 300,
    ...(skipReason ? { skipped: skipReason, candidate: urlList.length } : {}),
    ok: skipReason
      ? skipReason.startsWith("outside")
      : validation.errors.length === 0 &&
        (urlList.length === 0 || [200, 202].includes(indexNowStatus)),
    status: indexNowStatus,
    submitted: urlList.length,
    rejected: validation.errors.length,
    productsUpdated: isoDate(productsMeta.updatedAt),
    supabase,
    guard: {
      ok: guard.ok,
      sitemapUrls: guard.sitemapUrls,
      minWords: guard.minWords,
      durationMs: guard.durationMs,
      failures: guard.failures.slice(0, 10),
    },
    alertSent,
  });
}
