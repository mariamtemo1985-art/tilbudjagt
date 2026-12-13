#!/usr/bin/env node
/**
 * TilbudJagt production monitor.
 *
 * Runs from GitHub Actions every six hours. It checks the live site for the
 * failures that can break AdSense readiness, search indexing or affiliate
 * tracking: sitemap URLs, canonical/noindex tags, thin pages, ads.txt,
 * robots.txt, privacy disclosures and partner links.
 *
 * No dependencies: Node 20+ built-ins only.
 */
import fs from 'node:fs';
import tls from 'node:tls';

const BASE = 'https://www.tilbudjagt.dk';
const UA = 'TilbudJagt-Monitor/2.0 (+https://www.tilbudjagt.dk/)';
const ADS_LINE = 'google.com, pub-6832134002041834, DIRECT, f08c47fec0942fa0';
const failures = [];
const rows = [];

const add = (name, ok, detail) => {
  rows.push(`| ${ok ? '✅' : '❌'} | ${name} | ${String(detail).replace(/\|/g, '\\|').slice(0, 240)} |`);
  if (!ok) failures.push(`${name}: ${detail}`);
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(url, { timeout = 20000, retries = 2 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const started = Date.now();
    try {
      const res = await fetch(url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(timeout),
        headers: { 'user-agent': UA, accept: 'text/html,application/xml,text/plain,*/*' },
      });
      return { res, text: await res.text(), ms: Date.now() - started };
    } catch (error) {
      lastError = error;
      if (attempt < retries) await sleep(800 * (attempt + 1));
    }
  }
  throw lastError;
}

async function page(url) {
  const { res, text, ms } = await get(url);
  return {
    url,
    finalUrl: res.url || url,
    status: res.status,
    text,
    ms,
    robots: (text.match(/<meta[^>]+name=["']robots["'][^>]*>/i) || [''])[0],
    canonical: (text.match(/<link[^>]+rel=["']canonical["'][^>]*>/i) || [''])[0],
  };
}

const canonicalHref = (tag) => {
  const match = tag.match(/href=["']([^"']+)["']/i);
  return match ? match[1].replace(/&amp;/g, '&') : null;
};

const isNoindex = (tag) => /content=["'][^"']*noindex/i.test(tag);
const normalizeUrl = (value) => {
  if (!value) return value;
  const parsed = new URL(value);
  parsed.hash = '';
  if (parsed.pathname !== '/') parsed.pathname = parsed.pathname.replace(/\/+$/, '');
  if (parsed.pathname === '/') parsed.pathname = '';
  return parsed.toString().replace(/\/$/, '');
};

const htmlToText = (html) => html
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
  .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, ' ')
  .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&(?:[a-z]+|#\d+|#x[\da-f]+);/gi, ' ')
  .replace(/\s+/g, ' ')
  .trim();

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function run() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

const doh = async (name, type) => {
  const { text } = await get(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`, { timeout: 15000 });
  const json = JSON.parse(text);
  return (json.Answer || []).map((answer) => answer.data || '');
};

async function checkCorePages() {
  const paths = ['/', '/butikker', '/guides', '/produkter', '/rabatkoder', '/privacy.html', '/cookies.html', '/contact.html', '/about.html', '/saadan-vaelger-vi-tilbud.html', '/annoncering'];
  for (const path of paths) {
    try {
      const result = await page(`${BASE}${path}`);
      add(`Page ${path}`, result.status === 200, `HTTP ${result.status}, ${result.ms} ms`);
    } catch (error) {
      add(`Page ${path}`, false, error.message || String(error));
    }
  }
}

async function checkHeaders() {
  try {
    const { res } = await get(`${BASE}/`);
    const expected = [
      ['strict-transport-security', 'max-age='],
      ['content-security-policy', 'default-src'],
      ['x-content-type-options', 'nosniff'],
      ['x-frame-options', 'sameorigin'],
      ['referrer-policy', 'strict-origin'],
      ['permissions-policy', 'camera=()'],
    ];
    for (const [header, needle] of expected) {
      const value = res.headers.get(header) || '';
      add(`Header ${header}`, value.toLowerCase().includes(needle), value ? value.slice(0, 120) : 'missing');
    }
  } catch (error) {
    add('Security headers', false, error.message || String(error));
  }
}

async function checkTls() {
  await new Promise((resolve) => {
    const socket = tls.connect(
      { host: 'www.tilbudjagt.dk', servername: 'www.tilbudjagt.dk', port: 443, timeout: 15000 },
      () => {
        const cert = socket.getPeerCertificate();
        const days = Math.floor((new Date(cert.valid_to).getTime() - Date.now()) / 86400000);
        add('TLS certificate', days > 14, `expires ${cert.valid_to} (${days} days)`);
        socket.end();
        resolve();
      },
    );
    socket.on('error', (error) => {
      add('TLS certificate', false, error.message);
      resolve();
    });
    socket.on('timeout', () => {
      add('TLS certificate', false, 'timeout');
      socket.destroy();
      resolve();
    });
  });
}

async function checkDns() {
  try {
    const mx = await doh('tilbudjagt.dk', 'MX');
    add('MX record', mx.some((value) => value.includes('mx.simply.com')), mx.join(', ') || 'missing');
  } catch (error) {
    add('MX record', false, error.message || String(error));
  }
  try {
    const txt = (await doh('tilbudjagt.dk', 'TXT')).join(' ');
    add('SPF root', txt.includes('include:spf.simply.com') && txt.includes('-all'), txt.slice(0, 160));
  } catch (error) {
    add('SPF root', false, error.message || String(error));
  }
  try {
    const txt = (await doh('_dmarc.tilbudjagt.dk', 'TXT')).join(' ');
    add('DMARC policy', /p=(reject|quarantine)/i.test(txt), txt.slice(0, 160));
  } catch (error) {
    add('DMARC policy', false, error.message || String(error));
  }
  try {
    const txt = (await doh('send.tilbudjagt.dk', 'TXT')).join(' ');
    add('SPF send (Resend)', txt.includes('amazonses.com'), txt.slice(0, 160));
  } catch (error) {
    add('SPF send (Resend)', false, error.message || String(error));
  }
  try {
    const txt = (await doh('resend._domainkey.send.tilbudjagt.dk', 'TXT')).join(' ');
    add('DKIM send (Resend)', txt.includes('p='), `${txt.slice(0, 80)}...`);
  } catch (error) {
    add('DKIM send (Resend)', false, error.message || String(error));
  }
}

async function checkPolicyFiles() {
  try {
    const { res, text } = await get(`${BASE}/ads.txt`);
    const normalized = text.replace(/\r/g, '').trim();
    add('ads.txt status', res.status === 200, `HTTP ${res.status}`);
    add('ads.txt Google line', normalized.split('\n').some((line) => line.trim() === ADS_LINE), normalized.split('\n')[0] || 'missing');
    add('ads.txt no placeholder', !/pub-0{8,}/i.test(normalized), 'checked');
  } catch (error) {
    add('ads.txt', false, error.message || String(error));
  }

  try {
    const { res, text } = await get(`${BASE}/robots.txt`);
    const lower = text.toLowerCase();
    add('robots.txt status', res.status === 200, `HTTP ${res.status}`);
    add('robots.txt allows all', /user-agent:\s*\*/i.test(text) && !/^disallow:\s*\/\s*$/im.test(text), 'user-agent *');
    add('robots.txt sitemap', lower.includes(`sitemap: ${BASE.toLowerCase()}/sitemap.xml`), 'sitemap line');
  } catch (error) {
    add('robots.txt', false, error.message || String(error));
  }

  try {
    const { res, text } = await get(`${BASE}/privacy.html`);
    const lower = text.toLowerCase();
    add('privacy status', res.status === 200, `HTTP ${res.status}`);
    add('privacy AdSense disclosure', lower.includes('google adsense') || lower.includes('google adSense'.toLowerCase()), 'Google AdSense');
    add('privacy third-party vendors', lower.includes('third-party vendors') || lower.includes('tredjepartsannoncering') || text.includes('الجهات الخارجية'), 'DA/EN/AR');
    add('privacy Google ads settings', lower.includes('google.com/settings/ads'), 'google.com/settings/ads');
    add('privacy aboutads opt-out', lower.includes('aboutads.info'), 'aboutads.info');
    add('privacy affiliate disclosure', lower.includes('partner-ads') && (lower.includes('affiliate') || lower.includes('provision')), 'partner-ads');
    add('privacy word count', htmlToText(text).split(/\s+/).filter(Boolean).length >= 1000, `${htmlToText(text).split(/\s+/).filter(Boolean).length} words`);
  } catch (error) {
    add('privacy.html', false, error.message || String(error));
  }

  try {
    const { text } = await get(`${BASE}/`);
    add('homepage affiliate disclosure', /rel=["']sponsored/i.test(text) && text.includes('partner-ads.com'), 'sponsored links');
    add('homepage partner id', text.includes('partnerid=58143'), 'partnerid=58143');
  } catch (error) {
    add('homepage affiliate links', false, error.message || String(error));
  }

  try {
    const { res, text } = await get(`${BASE}/butikker/proshop`);
    add('store page status', res.status === 200, `HTTP ${res.status}`);
    add('store page affiliate disclosure', /rel=["']sponsored/i.test(text), 'rel=sponsored');
    add('store page partner id', text.includes('partnerid=58143'), 'partnerid=58143');
  } catch (error) {
    add('store page affiliate links', false, error.message || String(error));
  }
}

async function checkSitemap() {
  let urls = [];
  try {
    const { res, text } = await get(`${BASE}/sitemap.xml`);
    add('Sitemap status', res.status === 200, `HTTP ${res.status}`);
    urls = [...text.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((match) => match[1].replace(/&amp;/g, '&').trim());
    const unique = new Set(urls);
    add('Sitemap URL count', urls.length >= 100, `${urls.length} URLs`);
    add('Sitemap no duplicates', unique.size === urls.length, `${unique.size} unique`);
    add('Sitemap same origin', urls.every((url) => url.startsWith(`${BASE}/`) || url === BASE), 'www + https');
  } catch (error) {
    add('Sitemap', false, error.message || String(error));
    return;
  }

  if (!urls.length) return;

  const results = await mapLimit(urls, 6, async (url) => {
    try {
      const result = await page(url);
      const text = htmlToText(result.text);
      const words = text.split(/\s+/).filter(Boolean).length;
      const canonical = canonicalHref(result.canonical);
      const expected = normalizeUrl(result.finalUrl);
      const actual = canonical ? normalizeUrl(canonical) : null;
      return {
        url,
        status: result.status,
        words,
        noindex: isNoindex(result.robots),
        canonical,
        canonicalMatches: actual === expected,
        empty: text.includes('Ingen verificerede tilbud endnu'),
      };
    } catch (error) {
      return { url, error: error.message || String(error) };
    }
  });

  const badStatus = results.filter((item) => item.error || item.status !== 200);
  const thin = results.filter((item) => !item.error && item.status === 200 && item.words < 300);
  const noindex = results.filter((item) => item.noindex);
  const missingCanonical = results.filter((item) => !item.error && item.status === 200 && !item.canonical);
  const badCanonical = results.filter((item) => !item.error && item.status === 200 && item.canonical && !item.canonicalMatches);
  const empty = results.filter((item) => item.empty);
  const minWords = Math.min(...results.filter((item) => !item.error && item.status === 200).map((item) => item.words));

  add('Sitemap HTTP 200', badStatus.length === 0, `${urls.length - badStatus.length}/${urls.length}`);
  add('Sitemap thin pages', thin.length === 0, `${thin.length} below 300 words; min ${Number.isFinite(minWords) ? minWords : 'n/a'}`);
  add('Sitemap noindex', noindex.length === 0, `${noindex.length} noindex`);
  add('Sitemap canonical present', missingCanonical.length === 0, `${missingCanonical.length} missing`);
  add('Sitemap canonical match', badCanonical.length === 0, `${badCanonical.length} mismatched`);
  add('Sitemap empty-offer message', empty.length === 0, `${empty.length} found`);

  for (const [label, list] of [
    ['HTTP', badStatus],
    ['THIN', thin],
    ['NOINDEX', noindex],
    ['NOCANON', missingCanonical],
    ['CANON', badCanonical],
    ['EMPTY', empty],
  ]) {
    for (const item of list.slice(0, 10)) {
      const detail = item.error || `${item.status || ''} ${item.words || ''} ${item.canonical || ''}`.trim();
      console.error(`${label} ${item.url} ${detail}`);
    }
  }
}

(async () => {
  const started = new Date();
  await checkCorePages();
  await checkHeaders();
  await checkTls();
  await checkDns();
  await checkPolicyFiles();
  await checkSitemap();

  const report = `## Security, SEO and AdSense readiness report\n\nRun: ${started.toISOString()}\n\n| Status | Check | Detail |\n|---|---|---|\n${rows.join('\n')}\n`;
  fs.writeFileSync('report.md', report);
  console.log(report);
  if (failures.length) {
    console.error(`FAILURES (${failures.length}): ${failures.join(' | ')}`);
    process.exit(1);
  }
})().catch((error) => {
  console.error(error);
  fs.writeFileSync('report.md', `## Security, SEO and AdSense readiness report\n\nMonitor crashed: ${error.message}\n`);
  process.exit(1);
});
