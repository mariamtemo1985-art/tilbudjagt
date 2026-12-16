import productsMeta from "@/content/products-meta.json";
import { getPublishedGuides } from "@/lib/guides";
import { STORES } from "@/lib/stores";
import { runAdSenseGuard, sendAdSenseGuardAlert } from "@/lib/adsense-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SITE = "https://www.tilbudjagt.dk";
const HOST = "www.tilbudjagt.dk";
const KEY = "b54f68221c279d4187e499f5638abc1c";
const FALLBACK_DATE = "2026-11-19";
const SUPABASE_KEEPALIVE_QUERIES = 5;

async function pingSupabase(): Promise<{
  configured: boolean;
  statuses: number[];
}> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return { configured: false, statuses: [] };
  }

  const endpoint = `${url.replace(/\/+$/, "")}/rest/v1/stores?select=id&limit=1`;
  const statuses: number[] = [];
  for (let i = 0; i < SUPABASE_KEEPALIVE_QUERIES; i += 1) {
    try {
      const response = await fetch(endpoint, {
        headers: {
          apikey: key,
          Authorization: `Bearer ${key}`,
        },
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

function isoDate(value?: string): string {
  if (!value) return FALLBACK_DATE;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? FALLBACK_DATE : date.toISOString().slice(0, 10);
}

async function sitemapUrls(): Promise<string[]> {
  try {
    const response = await fetch(`${SITE}/sitemap.xml`, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (response.ok) {
      const xml = await response.text();
      const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)]
        .map((match) => match[1].replace(/&amp;/g, "&"))
        .filter((url) => url.startsWith(`${SITE}/`));
      if (urls.length > 0) return [...new Set(urls)];
    }
  } catch (error) {
    console.error(
      "Sitemap fetch for IndexNow failed:",
      error instanceof Error ? error.message : String(error),
    );
  }

  const urls = [
    `${SITE}/`,
    `${SITE}/butikker`,

    `${SITE}/guides`,
    `${SITE}/ugens-tilbud`,
    `${SITE}/rabatkoder`,
    `${SITE}/tilbud`,

    `${SITE}/annoncering`,
    `${SITE}/about.html`,
    `${SITE}/saadan-vaelger-vi-tilbud.html`,
    `${SITE}/contact.html`,
    `${SITE}/privacy.html`,
    `${SITE}/vilkaar.html`,
    `${SITE}/cookies.html`,
    ...getPublishedGuides().map((guide) => `${SITE}/guides/${guide.slug}`),
    ...STORES.map((store) => `${SITE}/butikker/${store.slug}`),
  ];
  return [...new Set(urls)];
}

export async function GET(request: Request) {
  const expected = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") || "";
  if (!expected || auth !== `Bearer ${expected}`) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const urls = await sitemapUrls();
  let indexNowStatus = 0;
  try {
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: HOST,
        key: KEY,
        keyLocation: `${SITE}/${KEY}.txt`,
        urlList: urls,
      }),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    indexNowStatus = response.status;
  } catch (error) {
    console.error("IndexNow request failed:", error instanceof Error ? error.message : String(error));
  }
  const supabase = await pingSupabase();
  const guard = await runAdSenseGuard();
  let alertSent = false;
  if (!guard.ok) console.error("AdSense guard failures:", guard.failures.join(" | "));
  // Email only for a failure a visitor can notice; minor issues are logged.
  if (guard.criticalFailures.length > 0) {
    alertSent = await sendAdSenseGuardAlert(guard);
  }

  return Response.json({
    ok: [200, 202].includes(indexNowStatus),
    status: indexNowStatus,
    submitted: urls.length,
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
