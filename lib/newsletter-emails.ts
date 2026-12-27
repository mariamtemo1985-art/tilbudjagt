/**
 * Newsletter emails (Danish only, 2026-12-27).
 *
 * Every email carries a working unsubscribe link (signed token, see
 * app/api/newsletter/route.ts) and names only Mariam and
 * support@tilbudjagt.dk. The free promise ("gratis tilbudsbrev") is the
 * wording already used on /vip and must not be changed here.
 */
export const NEWSLETTER_CONTACT = "support@tilbudjagt.dk";
export const NEWSLETTER_FREE_PROMISE = "gratis tilbudsbrev";

const wrapper = (title: string, body: string) => `<!doctype html>
<html lang="da"><head><meta charset="utf-8"><title>${title}</title></head>
<body style="margin:0;padding:24px;background:#f4f7f5;font-family:Arial,Helvetica,sans-serif;color:#1d2b22;line-height:1.55">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:10px;padding:24px">
${body}
<p style="font-size:13px;color:#4f5f55;margin-top:24px">Med venlig hilsen<br>Mariam · TilbudJagt.dk<br>
Spørgsmål? Skriv til <a href="mailto:${NEWSLETTER_CONTACT}">${NEWSLETTER_CONTACT}</a></p>
</div></body></html>`;

export function welcomeEmail(unsubscribeUrl: string): { subject: string; html: string; text: string } {
  const subject = "Velkommen til TilbudJagts tilbudsbrev";
  const html = wrapper(
    subject,
    `<h1 style="font-size:22px;margin:0 0 12px">Velkommen til TilbudJagt</h1>
<p>Hej, og tak fordi du tilmeldte dig vores ${NEWSLETTER_FREE_PROMISE}. Det koster dig ingenting, og du bestemmer selv, hvornår det skal stoppe.</p>
<p>Du modtager udvalgte tilbud, rabatkoder og guides fra danske butikker i din indbakke. Du behøver ingen konto, og du kan afmelde dig via linket i hver mail.</p>
<p>Du kan altid afmelde dig her: <a href="${unsubscribeUrl}">Afmeld tilbudsbrevet</a></p>`,
  );
  const text = `Velkommen til TilbudJagt

Tak fordi du tilmeldte dig vores ${NEWSLETTER_FREE_PROMISE}. Du modtager udvalgte tilbud, rabatkoder og guides fra danske butikker.

Afmeld tilbudsbrevet: ${unsubscribeUrl}

Med venlig hilsen
Mariam · TilbudJagt.dk
${NEWSLETTER_CONTACT}`;
  return { subject, html, text };
}

export function goodbyeEmail(): { subject: string; html: string; text: string } {
  const subject = "Du er afmeldt TilbudJagts tilbudsbrev";
  const html = wrapper(
    subject,
    `<h1 style="font-size:22px;margin:0 0 12px">Din afmelding er bekræftet</h1>
<p>Du er nu afmeldt TilbudJagts tilbudsbrev og modtager ikke flere breve fra os.</p>
<p>Du kan altid tilmelde dig igen på <a href="https://www.tilbudjagt.dk/vip">TilbudJagt.dk/vip</a>.</p>`,
  );
  const text = `Din afmelding er bekræftet

Du er nu afmeldt TilbudJagts tilbudsbrev og modtager ikke flere breve fra os.

Tilmeld dig igen: https://www.tilbudjagt.dk/vip

Mariam · TilbudJagt.dk
${NEWSLETTER_CONTACT}`;
  return { subject, html, text };
}

/** Headers that let mail clients unsubscribe in one click (RFC 8058). */
export function unsubscribeHeaders(unsubscribeUrl: string): Record<string, string> {
  return {
    "List-Unsubscribe": `<${unsubscribeUrl}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

export const RESEND_ENDPOINT = process.env.RESEND_API_URL || "https://api.resend.com/emails";
