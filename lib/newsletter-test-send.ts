import { RESEND_ENDPOINT, unsubscribeHeaders, welcomeEmail } from "@/lib/newsletter-emails";
import { tokenFor } from "@/lib/newsletter-token";

/**
 * The only place that sends the newsletter test e-mail (28 Dec 2026).
 *
 * The recipient is always process.env.NEWSLETTER_TEST_EMAIL. No caller can
 * pass an address: this function takes no arguments and never reads a request.
 * Nothing is written to Supabase. Both callers (the guarded cron-style route
 * /api/newsletter/test and the admin button /api/admin/newsletter-test) use
 * this function, so there is one single sending path.
 *
 * The result never contains the address.
 */
export type NewsletterTestResult =
  | { ok: true; status: number }
  | { ok: false; reason: "not-configured" | "send-failed"; status: number };

export async function sendNewsletterTest(): Promise<NewsletterTestResult> {
  const to = (process.env.NEWSLETTER_TEST_EMAIL ?? "").trim().toLowerCase();
  if (!to) return { ok: false, reason: "not-configured", status: 503 };
  const resend = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!resend || !from) return { ok: false, reason: "not-configured", status: 503 };

  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://www.tilbudjagt.dk";
  const unsubscribe = `${site}/api/newsletter?token=${tokenFor(to)}`;
  const mail = welcomeEmail(unsubscribe);
  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${resend}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      subject: `[TEST] ${mail.subject}`,
      html: mail.html,
      text: mail.text,
      headers: unsubscribeHeaders(unsubscribe),
    }),
  }).catch(() => null);
  if (!response || !response.ok) {
    return { ok: false, reason: "send-failed", status: response?.status ?? 502 };
  }
  return { ok: true, status: response.status };
}
