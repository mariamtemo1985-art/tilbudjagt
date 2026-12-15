import { runAdSenseGuard, sendAdSenseGuardAlert } from "@/lib/adsense-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const expected = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") || "";
  if (!expected || auth !== `Bearer ${expected}`) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const guard = await runAdSenseGuard();
  let alertSent = false;
  // Local dry-run/test mode: never send an email while exercising the guard.
  const alertsDisabled = process.env.GUARD_ALERTS_DISABLED === "1";
  if (!guard.ok && !alertsDisabled) {
    console.error("AdSense guard failures:", guard.failures.join(" | "));
    alertSent = await sendAdSenseGuardAlert(guard);
  }

  return Response.json({
    ok: guard.ok,
    sitemapUrls: guard.sitemapUrls,
    minWords: guard.minWords,
    durationMs: guard.durationMs,
    failures: guard.failures,
    checks: guard.checks,
    alertSent,
  });
}
