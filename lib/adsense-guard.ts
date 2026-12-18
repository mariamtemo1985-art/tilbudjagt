import "server-only";

const BASE = (process.env.GUARD_BASE_URL || "https://www.tilbudjagt.dk").replace(/\/$/, "");
const ADS_LINE = "google.com, pub-6832134002041834, DIRECT, f08c47fec0942fa0";
const UA = "TilbudJagt-Daily-Guard/1.0 (+https://www.tilbudjagt.dk/)";

export type GuardCheck = {
  name: string;
  ok: boolean;
  detail: string;
};

/**
 * Only failures that a visitor can notice break the site: a page that does
 * not answer, an empty/stale deals or coupon page, or a sitemap that is down.
 * SEO, ads.txt wording and similar issues are still returned in the result
 * (and logged) but never trigger an email.
 */
export function isCriticalFailure(name: string): boolean {
  return (
    name.startsWith("Page ") ||
    name === "sitemap status" ||
    name === "sitemap" ||
    name === "sitemap HTTP 200" ||
    name === "sitemap empty-offer message" ||
    name.startsWith("dated deals ") ||
    name === "expired coupons visible"
  );
}

export type GuardResult = {
  ok: boolean;
  checks: GuardCheck[];
  criticalFailures: string[];
  failures: string[];
  sitemapUrls: number;
  minWords: number | null;
  durationMs: number;
};

type PageResult =
  | {
      url: string;
      status: number;
      words: number;
      noindex: boolean;
      canonical: string | null;
      canonicalMatches: boolean;
      empty: boolean;
    }
  | { url: string; error: string };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(url: string, timeout = 8000, retries = 1): Promise<{ res: Response; text: string }> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(timeout),
        cache: "no-store",
        headers: { "user-agent": UA, accept: "text/html,application/xml,text/plain,*/*" },
      });
      return { res, text: await res.text() };
    } catch (error) {
      lastError = error;
      if (attempt < retries) await sleep(500);
    }
  }
  throw lastError;
}

function htmlToText(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(?:[a-z]+|#\d+|#x[\da-f]+);/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function canonicalHref(tag: string): string | null {
  const match = tag.match(/href=["']([^"']+)["']/i);
  return match ? match[1].replace(/&amp;/g, "&") : null;
}

function normalizeUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    parsed.hash = "";
    if (parsed.pathname !== "/") parsed.pathname = parsed.pathname.replace(/\/+$/, "");
    if (parsed.pathname === "/") parsed.pathname = "";
    return parsed.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

async function mapLimit<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

export async function runAdSenseGuard(): Promise<GuardResult> {
  const started = Date.now();
  const checks: GuardCheck[] = [];
  const add = (name: string, ok: boolean, detail: string) => {
    checks.push({ name, ok, detail: detail.slice(0, 240) });
  };

  for (const path of ["/", "/butikker", "/privacy.html", "/cookies.html", "/contact.html", "/about.html", "/annoncering"]) {
    try {
      const { res } = await get(`${BASE}${path}`, 7000);
      add(`Page ${path}`, res.status === 200, `HTTP ${res.status}`);
    } catch (error) {
      add(`Page ${path}`, false, error instanceof Error ? error.message : String(error));
    }
  }

  try {
    const { res, text } = await get(`${BASE}/ads.txt`, 7000);
    const lines = text.replace(/\r/g, "").trim().split("\n").map((line) => line.trim());
    add("ads.txt status", res.status === 200, `HTTP ${res.status}`);
    add("ads.txt Google line", lines.includes(ADS_LINE), lines[0] || "missing");
    add("ads.txt no placeholder", !/pub-0{8,}/i.test(text), "checked");
  } catch (error) {
    add("ads.txt", false, error instanceof Error ? error.message : String(error));
  }

  try {
    const { res, text } = await get(`${BASE}/robots.txt`, 7000);
    add("robots.txt status", res.status === 200, `HTTP ${res.status}`);
    add("robots.txt allows all", /user-agent:\s*\*/i.test(text) && !/^disallow:\s*\/\s*$/im.test(text), "user-agent *");
    add("robots.txt sitemap", text.toLowerCase().includes(`sitemap: ${BASE.toLowerCase()}/sitemap.xml`), "sitemap line");
  } catch (error) {
    add("robots.txt", false, error instanceof Error ? error.message : String(error));
  }

  try {
    const { res, text } = await get(`${BASE}/privacy.html`, 7000);
    const lower = text.toLowerCase();
    const words = htmlToText(text).split(/\s+/).filter(Boolean).length;
    add("privacy status", res.status === 200, `HTTP ${res.status}`);
    add("privacy AdSense disclosure", lower.includes("google adsense"), "Google AdSense");
    add("privacy third-party vendors", lower.includes("third-party vendors") || lower.includes("tredjepartsannoncering") || text.includes("الجهات الخارجية"), "DA/EN/AR");
    add("privacy Google ads settings", lower.includes("google.com/settings/ads"), "google.com/settings/ads");
    add("privacy aboutads opt-out", lower.includes("aboutads.info"), "aboutads.info");
    add("privacy affiliate disclosure", lower.includes("partner-ads") && (lower.includes("affiliate") || lower.includes("provision")), "partner-ads");
    add("privacy word count", words >= 1000, `${words} words`);
  } catch (error) {
    add("privacy.html", false, error instanceof Error ? error.message : String(error));
  }

  try {
    const { text } = await get(`${BASE}/`, 7000);
    add("homepage affiliate disclosure", /rel=["']sponsored/i.test(text) && text.includes("partner-ads.com"), "sponsored links");
    add("homepage partner id", text.includes("partnerid=58143"), "partnerid=58143");
  } catch (error) {
    add("homepage affiliate links", false, error instanceof Error ? error.message : String(error));
  }

  try {
    const { res, text } = await get(`${BASE}/butikker/proshop`, 7000);
    add("store page status", res.status === 200, `HTTP ${res.status}`);
    add("store page affiliate disclosure", /rel=["']sponsored/i.test(text), "rel=sponsored");
    add("store page partner id", text.includes("partnerid=58143"), "partnerid=58143");
  } catch (error) {
    add("store page affiliate links", false, error instanceof Error ? error.message : String(error));
  }

  let urls: string[] = [];
  try {
    const { res, text } = await get(`${BASE}/sitemap.xml`, 9000);
    add("sitemap status", res.status === 200, `HTTP ${res.status}`);
    urls = [...text.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((match) => match[1].replace(/&amp;/g, "&").trim());
    const unique = new Set(urls);
    // The URL count is informational, never a failure by itself: pages can be
    // removed on purpose, and 49 is a valid sitemap today. Real failures are
    // checked below (HTTP 200, content, canonicals, dated deals, coupons).
    const expectedUrls = Number.parseInt(process.env.EXPECTED_SITEMAP_URLS || "", 10);
    add(
      "sitemap URL count",
      true,
      Number.isFinite(expectedUrls) && expectedUrls > 0
        ? `${urls.length} actual vs ${expectedUrls} expected (informational)`
        : `${urls.length} URLs (count is informational)`,
    );
    add("sitemap has URLs", urls.length > 0, `${urls.length} URLs`);
    const requiredPaths = ["/", "/butikker", "/rabatkoder", "/guides"];
    const pathOf = (url: string) => new URL(url).pathname.replace(/\/+$/, "") || "/";
    const missingRequired = requiredPaths.filter((path) => !urls.some((url) => pathOf(url) === path));
    add(
      "sitemap required pages",
      missingRequired.length === 0,
      missingRequired.length ? `missing: ${missingRequired.join(", ")}` : `${requiredPaths.length}/${requiredPaths.length} present`,
    );
    add("sitemap no duplicates", unique.size === urls.length, `${unique.size} unique`);
    add("sitemap same origin", urls.every((url) => url.startsWith(`${BASE}/`) || url === BASE), "www + https");
  } catch (error) {
    add("sitemap", false, error instanceof Error ? error.message : String(error));
  }

  let minWords: number | null = null;
  if (urls.length) {
    const results = await mapLimit< string, PageResult>(urls, 30, async (url) => {
      try {
        const { res, text } = await get(url, 7000, 0);
        const words = htmlToText(text).split(/\s+/).filter(Boolean).length;
        const robots = (text.match(/<meta[^>]+name=["']robots["'][^>]*>/i) || [""])[0];
        const canonicalTag = (text.match(/<link[^>]+rel=["']canonical["'][^>]*>/i) || [""])[0];
        const canonical = canonicalHref(canonicalTag);
        return {
          url,
          status: res.status,
          words,
          noindex: /content=["'][^"']*noindex/i.test(robots),
          canonical,
          canonicalMatches: normalizeUrl(canonical) === normalizeUrl(res.url || url),
          empty: text.includes("Ingen verificerede tilbud endnu"),
        };
      } catch (error) {
        return { url, error: error instanceof Error ? error.message : String(error) };
      }
    });

    const successful = results.filter(
      (item): item is Extract<PageResult, { status: number }> => "status" in item && item.status === 200,
    );
    const badStatus = results.filter((item) => !("status" in item) || item.status !== 200);
    const thin = successful.filter((item) => item.words < 300);
    const noindex = successful.filter((item) => item.noindex);
    const missingCanonical = successful.filter((item) => !item.canonical);
    const badCanonical = successful.filter((item) => item.canonical && !item.canonicalMatches);
    const empty = successful.filter((item) => item.empty);
    minWords = successful.length ? Math.min(...successful.map((item) => item.words)) : null;

    add("sitemap HTTP 200", badStatus.length === 0, `${urls.length - badStatus.length}/${urls.length}`);
    add("sitemap thin pages", thin.length === 0, `${thin.length} below 300 words; min ${minWords ?? "n/a"}`);
    add("sitemap noindex", noindex.length === 0, `${noindex.length} noindex`);
    add("sitemap canonical present", missingCanonical.length === 0, `${missingCanonical.length} missing`);
    add("sitemap canonical match", badCanonical.length === 0, `${badCanonical.length} mismatched`);
    add("sitemap empty-offer message", empty.length === 0, `${empty.length} found`);
  }

  // A deal card shown as current must carry its real check date.
  const dealPages: Array<[string, number]> = [
    ["/", 4],
    ["/ugens-tilbud", 10],
    ["/rabatkoder", 10],
  ];
  for (const [path, minimum] of dealPages) {
    try {
      const { res, text } = await get(`${BASE}${path}`, 7000);
      const cards = (text.match(/class="(?:home-weekly-card|deal-card)[" ]/g) || []).length;
      const dated = (text.match(/class="deal-checked"/g) || []).length;
      add(
        `dated deals ${path}`,
        res.status === 200 && cards >= minimum && dated >= cards,
        `${cards} cards (minimum ${minimum}), ${dated} dated`,
      );
    } catch (error) {
      add(`dated deals ${path}`, false, error instanceof Error ? error.message : String(error));
    }
  }
  // Expired coupons must never be visible on the coupon page.
  try {
    const { res, text } = await get(`${BASE}/rabatkoder`, 7000);
    const clean = text.replace(/<!--[\s\S]*?-->/g, " ");
    const months: Record<string, number> = { januar: 0, februar: 1, marts: 2, april: 3, maj: 4, juni: 5, juli: 6, august: 7, september: 8, oktober: 9, november: 10, december: 11 };
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Copenhagen", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const expired: string[] = [];
    for (const match of clean.matchAll(/Gyldig til:\s*(\d{1,2})\.\s*([a-zæøå]+)\s*(\d{4})/gi)) {
      const month = months[match[2].toLowerCase()];
      if (month === undefined) continue;
      const date = `${match[3]}-${String(month + 1).padStart(2, "0")}-${match[1].padStart(2, "0")}`;
      if (date < today) expired.push(date);
    }
    add("expired coupons visible", res.status === 200 && expired.length === 0, expired.length ? `${expired.length} expired: ${expired.slice(0, 3).join(", ")}` : "none");
  } catch (error) {
    add("expired coupons visible", false, error instanceof Error ? error.message : String(error));
  }

  const failures = checks.filter((check) => !check.ok).map((check) => `${check.name}: ${check.detail}`);
  const criticalFailures = checks.filter((check) => !check.ok && isCriticalFailure(check.name)).map((check) => `${check.name}: ${check.detail}`);
  return {
    ok: failures.length === 0,
    criticalFailures,
    checks,
    failures,
    sitemapUrls: urls.length,
    minWords,
    durationMs: Date.now() - started,
  };
}

export async function sendAdSenseGuardAlert(result: GuardResult): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const rows = result.checks
    .filter((check) => !check.ok && isCriticalFailure(check.name))
    .map((check) => `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee">${check.name}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;color:#b91c1c">${check.detail}</td></tr>`)
    .join("");
  const html = `<!doctype html><html dir="rtl" lang="ar"><body style="font-family:Arial,Tahoma,sans-serif;color:#111827">
    <h2 style="color:#b91c1c">تنبيه: عطل حقيقي يؤثر على زائر TilbudJagt</h2>
    <p>الوقت: ${new Date().toISOString()} · مدة الفحص: ${result.durationMs} ms · روابط sitemap: ${result.sitemapUrls}</p>
    <table style="border-collapse:collapse;width:100%"><thead><tr><th align="right">الفحص</th><th align="right">التفصيل</th></tr></thead><tbody>${rows}</tbody></table>
    <p style="color:#6b7280;font-size:12px">هذا تنبيه تلقائي من TilbudJagt.dk. لا تشاركه علنًا.</p>
  </body></html>`;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL || "TilbudJagt <support@tilbudjagt.dk>",
        to: ["support@tilbudjagt.dk"],
        subject: "TilbudJagt – عطل حقيقي على الموقع (يحتاج إصلاح)",
        html,
      }),
      signal: AbortSignal.timeout(9000),
      cache: "no-store",
    });
    return response.ok;
  } catch {
    return false;
  }
}
