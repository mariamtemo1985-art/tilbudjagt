import { createHash, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { sendNewsletterTest } from "@/lib/newsletter-test-send";

/**
 * Admin button: one newsletter test e-mail per press (28 Dec 2026).
 *
 * - Protected by the existing admin password (ADMIN_PASSWORD,
 *   «x-admin-password» header), same as /api/admin/stores.
 * - Accepts no address: the body must not contain any field, and query
 *   parameters are ignored. The recipient is always NEWSLETTER_TEST_EMAIL
 *   inside lib/newsletter-test-send.ts.
 * - Does not create or write any subscriber.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string): boolean {
  const left = createHash("sha256").update(a).digest();
  const right = createHash("sha256").update(b).digest();
  return timingSafeEqual(left, right);
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(`admin-newsletter-test:${clientIp(request)}`, 3, 10 * 60 * 1000);
  if (!limited.ok) return tooManyRequests(limited.retryAfter);
  if (Number(request.headers.get("content-length") || 0) > 1_000) {
    return NextResponse.json({ error: "Forespørgslen er for stor." }, { status: 413 });
  }
  const expectedPassword = process.env.ADMIN_PASSWORD ?? "";
  const suppliedPassword = request.headers.get("x-admin-password") ?? "";
  if (!expectedPassword || !safeEqual(suppliedPassword, expectedPassword)) {
    return NextResponse.json({ error: "Forkert adgangskode." }, { status: 401 });
  }
  const raw = await request.text().catch(() => "");
  const body = raw ? (JSON.parse(raw) as unknown) : {};
  if (body === null || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length > 0) {
    return NextResponse.json({ error: "Ingen modtager kan angives. Testen går kun til den konfigurerede testadresse." }, { status: 400 });
  }

  const result = await sendNewsletterTest();
  if (!result.ok) {
    if (result.reason === "not-configured") {
      return NextResponse.json({ sent: false, error: "NEWSLETTER_TEST_EMAIL eller afsenderen er ikke konfigureret. Intet er sendt." }, { status: 503 });
    }
    return NextResponse.json({ sent: false, error: "Afleveringen til mailudbyderen fejlede. Intet er sendt." }, { status: 502 });
  }
  return NextResponse.json({ sent: true, status: result.status });
}
