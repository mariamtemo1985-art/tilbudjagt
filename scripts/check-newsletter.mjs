#!/usr/bin/env node
/**
 * Newsletter gate (2026-12-27). No network, no sending.
 *
 * Blocks a publish when
 *   - the welcome email has no working unsubscribe link or List-Unsubscribe header,
 *   - an email template names anyone other than Mariam and support@tilbudjagt.dk,
 *     contains a phone number or another e-mail address,
 *   - the free promise wording on /vip and in the emails no longer matches,
 *   - the test route can send to any address other than NEWSLETTER_TEST_EMAIL,
 *     is not protected by CRON_SECRET, or writes to Supabase.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(path.join(root, p), "utf8");
const errors = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };

const emails = read("lib/newsletter-emails.ts");
const route = read("app/api/newsletter/route.ts");
const test = read("app/api/newsletter/test/route.ts");
const vip = read("components/vip-waitlist-form.tsx") + read("app/vip/page.tsx");
const adminTest = read("app/api/admin/newsletter-test/route.ts");
const adminClient = read("app/admin/admin-client.tsx");
const sender = read("lib/newsletter-test-send.ts");

ok(/welcomeEmail\(unsubscribeUrl: string\)/.test(emails), "welcomeEmail must take the unsubscribe URL");
ok(/href="\$\{unsubscribeUrl\}"/.test(emails), "welcome email has no unsubscribe link");
ok(/unsubscribeUrl\}\)/.test(emails) || /: \$\{unsubscribeUrl\}/.test(emails), "welcome text version has no unsubscribe link");
ok(/List-Unsubscribe/.test(emails) && /List-Unsubscribe-Post/.test(emails), "List-Unsubscribe headers missing");
{
  const route = readFileSync(path.join(root, "app/api/newsletter/route.ts"), "utf8");
  ok(/List-Unsubscribe=One-Click/.test(emails) && /raw\.trim\(\) === "List-Unsubscribe=One-Click"/.test(route), "one-click unsubscribe header promised but not handled by the route");
}
ok(/unsubscribeHeaders\(unsubscribe\)/.test(route), "welcome send does not use the unsubscribe headers");
ok(/welcomeEmail\(unsubscribe\)/.test(route), "welcome send does not use the shared template");
ok(/goodbyeEmail\(\)/.test(route), "goodbye mail does not use the shared template");
ok(/NEWSLETTER_FREE_PROMISE = "gratis tilbudsbrev"/.test(emails), "free promise wording changed");
ok(/gratis tilbudsbrev/.test(vip), "site no longer promises a gratis tilbudsbrev – wording must match the email");

for (const [name, src] of [["lib/newsletter-emails.ts", emails], ["app/api/newsletter/route.ts", route], ["app/api/newsletter/test/route.ts", test], ["lib/newsletter-test-send.ts", sender], ["app/api/admin/newsletter-test/route.ts", adminTest], ["app/admin/admin-client.tsx", adminClient]]) {
  const mails = new Set((src.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? []).filter((m) => !m.endsWith("@resend.com")));
  ok([...mails].every((m) => m === "support@tilbudjagt.dk"), `${name}: unexpected e-mail address ${[...mails].filter((m) => m !== "support@tilbudjagt.dk").join(", ")}`);
  ok(!/(?:\+45|\b\d{2}\s\d{2}\s\d{2}\s\d{2}\b)/.test(src.replace(/\/\/.*$/gm, "")), `${name}: phone number in newsletter code`);
  ok(!/\b(Mariam|Mariem)\s+[A-ZÆØÅ][a-zæøå]+\b/.test(src), `${name}: full name next to Mariam`);
}

ok(/process\.env\.CRON_SECRET/.test(test) && /timingSafeEqual/.test(test), "test route not protected by CRON_SECRET");
ok(/NEWSLETTER_TEST_EMAIL/.test(test), "test route has no test-address env");
ok(/if \(to !== testAddress\)/.test(test), "test route does not refuse non-test addresses");
ok(/body\?\.send !== true/.test(test), "test route sends without an explicit send:true");
ok(/typeof body\.to !== "string"/.test(test), "test route accepts non-string «to» values");
ok(!/rest\/v1\//.test(test), "test route writes to Supabase");
ok(/RESEND_ENDPOINT/.test(test) && /RESEND_ENDPOINT/.test(route), "email endpoint not centralised");

// Admin newsletter-test button (28 Dec 2026): one sending path, admin password
// required, no address from the request, recipient only from the env variable.
ok(/sendNewsletterTest\(\)/.test(test), "cron test route does not use the shared test sender");
ok(/sendNewsletterTest\(\)/.test(adminTest), "admin test route does not use the shared test sender");
ok(/RESEND_ENDPOINT/.test(sender), "shared test sender bypasses RESEND_ENDPOINT");
ok(/process\.env\.NEWSLETTER_TEST_EMAIL/.test(sender), "shared test sender does not read NEWSLETTER_TEST_EMAIL");
ok(/export async function sendNewsletterTest\(\): Promise/.test(sender), "shared test sender must not accept arguments");
ok(!/rest\/v1\//.test(sender) && !/rest\/v1\//.test(adminTest), "test sender writes to Supabase");
ok(/process\.env\.ADMIN_PASSWORD/.test(adminTest) && /timingSafeEqual/.test(adminTest), "admin test route is not protected by the admin password");
ok(/x-admin-password/.test(adminTest), "admin test route does not read the admin password header");
ok(/Object\.keys\(body\)\.length > 0/.test(adminTest), "admin test route accepts a request body");
ok(!/searchParams/.test(adminTest) && !/body\?\.to/.test(adminTest) && !/body\.to/.test(adminTest), "admin test route reads an address from the request");
ok(/\/api\/admin\/newsletter-test/.test(adminClient) && /x-admin-password/.test(adminClient), "admin page has no guarded newsletter test button");

if (errors.length) {
  console.error("NEWSLETTER GATE BLOCKED:");
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}
console.log("Newsletter gate OK: templates, unsubscribe headers, privacy wording and guarded test route.");
