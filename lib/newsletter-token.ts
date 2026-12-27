import { createHash, createHmac, timingSafeEqual } from "crypto";

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const secret = () => process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.RESEND_API_KEY || "";

/** Signed, one-year unsubscribe token: base64url(email|issuedAt|HMAC). */
export function tokenFor(email: string): string {
  const payload = `${email}|${Date.now()}`;
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url");
  return Buffer.from(`${payload}|${sig}`).toString("base64url");
}

export function emailFromToken(token: string): string | null {
  try {
    const raw = Buffer.from(token, "base64url").toString();
    const cut = raw.lastIndexOf("|");
    const payload = raw.slice(0, cut);
    const sig = raw.slice(cut + 1);
    const split = payload.lastIndexOf("|");
    const email = payload.slice(0, split);
    const issued = Number(payload.slice(split + 1));
    const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (!emailPattern.test(email) || Date.now() - issued > 31536000000 || a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return email;
  } catch {
    return null;
  }
}

export function welcomeIdempotencyKey(email: string, consentAt: string): string {
  return `welcome-${createHash("sha256").update(`${email}|${consentAt}`).digest("hex")}`;
}
