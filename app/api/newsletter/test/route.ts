import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { RESEND_ENDPOINT, unsubscribeHeaders, welcomeEmail } from "@/lib/newsletter-emails";
import { tokenFor } from "@/lib/newsletter-token";
import { sendNewsletterTest } from "@/lib/newsletter-test-send";

/**
 * Safe test send (2026-12-27). Prepared only – nothing is sent until Mariam
 * the owner (or her helper) puts a test address in the Vercel env
 * NEWSLETTER_TEST_EMAIL – never in code – and calls
 * this route with {"send":true}.
 *
 * - Requires the existing CRON_SECRET header (x-cron-secret).
 * - Only ever sends to NEWSLETTER_TEST_EMAIL; any other address is refused,
 *   so no subscriber or third party can be mailed.
 * - Does not write to Supabase (no new subscribers).
 * - {"send":true} must be explicit; otherwise the rendered email and headers
 *   are returned as a dry run.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: NextRequest) {
  const expected = process.env.CRON_SECRET ?? "";
  const supplied = request.headers.get("x-cron-secret") ?? "";
  if (!expected || supplied.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(supplied), Buffer.from(expected));
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  // Only a single plain string is accepted; lists, objects and empty strings
  // are refused before any comparison.
  if (body?.to !== undefined && (typeof body.to !== "string" || !body.to.trim())) {
    return NextResponse.json({ error: "Refused: «to» must be one e-mail address string." }, { status: 400 });
  }
  const testAddress = (process.env.NEWSLETTER_TEST_EMAIL ?? "").trim().toLowerCase();
  // Without an explicit address the route targets only the configured test
  // address; any other address is still refused below.
  const to = String(body?.to ?? testAddress).trim().toLowerCase();
  if (!testAddress) {
    return NextResponse.json(
      { error: "NEWSLETTER_TEST_EMAIL is not configured. No email was sent.", configured: false },
      { status: 503 },
    );
  }
  if (to !== testAddress) {
    return NextResponse.json(
      { error: "Refused: the test route only sends to the configured test address.", configured: true },
      { status: 403 },
    );
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://www.tilbudjagt.dk";
  const mail = welcomeEmail(`${site}/api/newsletter?token=${tokenFor(to)}`);
  const payload = {
    from: process.env.RESEND_FROM_EMAIL ?? "",
    to: [to],
    subject: `[TEST] ${mail.subject}`,
    html: mail.html,
    text: mail.text,
    headers: unsubscribeHeaders(`${site}/api/newsletter?token=${tokenFor(to)}`),
  };

  if (body?.send !== true) {
    return NextResponse.json({ dryRun: true, sent: false, payload });
  }

  // One shared sending path (lib/newsletter-test-send.ts): always
  // NEWSLETTER_TEST_EMAIL, never the address from the request.
  const result = await sendNewsletterTest();
  if (!result.ok && result.reason === "not-configured") {
    return NextResponse.json({ error: "RESEND_API_KEY or RESEND_FROM_EMAIL missing. No email was sent." }, { status: 503 });
  }
  return NextResponse.json({ dryRun: false, sent: result.ok, status: result.status });
}
