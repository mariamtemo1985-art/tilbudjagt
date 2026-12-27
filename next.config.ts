import type { NextConfig } from "next";

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  {
    key: "Content-Security-Policy",
    value:
      "default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'; object-src 'none'; img-src 'self' data: https:; font-src 'self' data: https://fonts.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://pagead2.googlesyndication.com https://fundingchoicesmessages.google.com https://www.google.com https://www.gstatic.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://www.googletagmanager.com https://www.clarity.ms https://scripts.clarity.ms; frame-src 'self' https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://www.google.com https://fundingchoicesmessages.google.com https://ep2.adtrafficquality.google; connect-src 'self' https:; upgrade-insecure-requests",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: { "/api/compare": ["./content/price-search.json"] },
  reactStrictMode: true,
  async redirects() {
    return [
      { source: "/privatliv", destination: "/privacy", permanent: true },
      // 2026-12-27: the choosing-offers page only exists as the static .html file;
      // the clean path returned 404.
      { source: "/saadan-vaelger-vi-tilbud", destination: "/saadan-vaelger-vi-tilbud.html", permanent: true },
      { source: "/cookies", destination: "/cookies.html", permanent: false },
      { source: "/vilkaar", destination: "/vilkaar.html", permanent: false },
      { source: "/about", destination: "/about.html", permanent: false },
      { source: "/contact", destination: "/contact.html", permanent: false },
      // 2026-12-14: Danish only. The half-finished English and Arabic copies
      // are retired with permanent redirects, not just a noindex header.
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/", permanent: true },
      { source: "/ar", destination: "/", permanent: true },
      { source: "/ar/:path*", destination: "/", permanent: true },
      // 2026-12-14: the feed catalogue and the old partner list are retired;
      // they contradicted the simplified, reviewed store overview.
      { source: "/produkter", destination: "/butikker", permanent: true },
      { source: "/en/produkter", destination: "/en/butikker", permanent: true },
      { source: "/ar/produkter", destination: "/ar/butikker", permanent: true },
      { source: "/partnere", destination: "/butikker", permanent: true },
      { source: "/en/partnere", destination: "/en/butikker", permanent: true },
      { source: "/ar/partnere", destination: "/ar/butikker", permanent: true },
      // 2026-12-14: the old headphone slug was misspelled; use a clear Danish slug.
      { source: "/tilbud/hoereboen", destination: "/tilbud/headset", permanent: true },
      // 2026-12-14: thin doorway guides were merged into the remaining
      // editorial guides; old URLs redirect instead of returning 404.
      { source: "/guides/tilbudsaviser-uden-overforbrug", destination: "/guides", permanent: true },
      { source: "/en/guides/tilbudsaviser-uden-overforbrug", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/tilbudsaviser-uden-overforbrug", destination: "/ar/guides", permanent: true },
      { source: "/guides/spot-falske-anmeldelser", destination: "/guides", permanent: true },
      { source: "/en/guides/spot-falske-anmeldelser", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/spot-falske-anmeldelser", destination: "/ar/guides", permanent: true },
      { source: "/guides/black-friday-tjekliste", destination: "/guides", permanent: true },
      { source: "/en/guides/black-friday-tjekliste", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/black-friday-tjekliste", destination: "/ar/guides", permanent: true },
      { source: "/guides/netto-tilbudsavis", destination: "/guides", permanent: true },
      { source: "/en/guides/netto-tilbudsavis", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/netto-tilbudsavis", destination: "/ar/guides", permanent: true },
      { source: "/guides/foetex-tilbudsavis", destination: "/guides", permanent: true },
      { source: "/en/guides/foetex-tilbudsavis", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/foetex-tilbudsavis", destination: "/ar/guides", permanent: true },
      { source: "/guides/rema-1000-tilbudsavis", destination: "/guides", permanent: true },
      { source: "/en/guides/rema-1000-tilbudsavis", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/rema-1000-tilbudsavis", destination: "/ar/guides", permanent: true },
      { source: "/guides/lidl-tilbudsavis", destination: "/guides", permanent: true },
      { source: "/en/guides/lidl-tilbudsavis", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/lidl-tilbudsavis", destination: "/ar/guides", permanent: true },
      { source: "/guides/julebudget-og-julemad", destination: "/guides", permanent: true },
      { source: "/en/guides/julebudget-og-julemad", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/julebudget-og-julemad", destination: "/ar/guides", permanent: true },
      { source: "/guides/black-friday-2026-danmark", destination: "/guides", permanent: true },
      { source: "/en/guides/black-friday-2026-danmark", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/black-friday-2026-danmark", destination: "/ar/guides", permanent: true },
      { source: "/guides/power-tilbud-og-rabatkode", destination: "/guides", permanent: true },
      { source: "/en/guides/power-tilbud-og-rabatkode", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/power-tilbud-og-rabatkode", destination: "/ar/guides", permanent: true },
      { source: "/guides/elgiganten-rabatkode-og-tilbud", destination: "/guides", permanent: true },
      { source: "/en/guides/elgiganten-rabatkode-og-tilbud", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/elgiganten-rabatkode-og-tilbud", destination: "/ar/guides", permanent: true },
      { source: "/guides/saadan-tjekker-vi-tilbud", destination: "/guides", permanent: true },
      { source: "/en/guides/saadan-tjekker-vi-tilbud", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/saadan-tjekker-vi-tilbud", destination: "/ar/guides", permanent: true },
      { source: "/guides/julegaver-under-200-kr", destination: "/guides", permanent: true },
      { source: "/en/guides/julegaver-under-200-kr", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/julegaver-under-200-kr", destination: "/ar/guides", permanent: true },
      { source: "/guides/levering-for-jul-2026", destination: "/guides", permanent: true },
      { source: "/en/guides/levering-for-jul-2026", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/levering-for-jul-2026", destination: "/ar/guides", permanent: true },
      { source: "/guides/cyber-monday-2026-danmark", destination: "/guides", permanent: true },
      { source: "/en/guides/cyber-monday-2026-danmark", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/cyber-monday-2026-danmark", destination: "/ar/guides", permanent: true },
      { source: "/guides/saadan-tjekker-du-en-serloes-webshop", destination: "/guides", permanent: true },
      { source: "/en/guides/saadan-tjekker-du-en-serloes-webshop", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/saadan-tjekker-du-en-serloes-webshop", destination: "/ar/guides", permanent: true },
      { source: "/guides/billig-aftensmad-og-madplan", destination: "/guides", permanent: true },
      { source: "/en/guides/billig-aftensmad-og-madplan", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/billig-aftensmad-og-madplan", destination: "/ar/guides", permanent: true },
      { source: "/guides/indret-hjemmet-uden-overforbrug", destination: "/guides", permanent: true },
      { source: "/en/guides/indret-hjemmet-uden-overforbrug", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/indret-hjemmet-uden-overforbrug", destination: "/ar/guides", permanent: true },
      { source: "/guides/proteinpulver-og-greens-guide", destination: "/guides", permanent: true },
      { source: "/en/guides/proteinpulver-og-greens-guide", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/proteinpulver-og-greens-guide", destination: "/ar/guides", permanent: true },
      { source: "/guides/koekken-og-husholdning-spar-penge", destination: "/guides", permanent: true },
      { source: "/en/guides/koekken-og-husholdning-spar-penge", destination: "/en/guides", permanent: true },
      { source: "/ar/guides/koekken-og-husholdning-spar-penge", destination: "/ar/guides", permanent: true },
      {
        source: "/om-os",
        destination: "/about.html",
        permanent: true,
      },
      {
        source: "/om-os/",
        destination: "/about.html",
        permanent: true,
      },
      {
        source: "/en/guides/julebudget-og-julemad",
        destination: "/en/guides",
        permanent: true,
      },
      // 2026-12-25: Google still lists two legacy 404s. Neither has an
      // internal link any more (gate: site-integrity-gate.mjs); permanent
      // redirects let Google drop them instead of re-crawling 404s.
      {
        source: "/butikker/365discount",
        destination: "/butikker",
        permanent: true,
      },
      {
        source: "/&/:path*",
        destination: "/",
        permanent: true,
      },
      {
        source: "/&",
        destination: "/",
        permanent: true,
      },
      {
        source: "/&/",
        destination: "/",
        permanent: true,
      },
      {
        source: "/butikker/lauridsen-vine",
        destination: "/butikker",
        permanent: true,
      },
      {
        source: "/en/butikker/lauridsen-vine",
        destination: "/en/butikker",
        permanent: true,
      },
    ];
  },
  // 2026-12-25: /privacy is a clean, working page (200) that serves the
  // reviewed privacy policy file; /privacy.html keeps working and points its
  // canonical at /privacy. No redirect chain: /privatliv -> /privacy (301).
  async rewrites() {
    return [{ source: "/privacy", destination: "/privacy.html" }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/feed.xml",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/produkter",
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      },
      {
        source: "/produkter",
        has: [{ type: "query", key: "q" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      },
      // Search results (store search and price search) are thin: any request
      // with ?q is noindex,follow for every crawler, before any JavaScript.
      {
        source: "/",
        has: [{ type: "query", key: "q" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      },
      {
        source: "/butikker",
        has: [{ type: "query", key: "q" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
      },
      {
        source: "/ar",
        headers: [
          { key: "Content-Language", value: "ar" },
          { key: "X-Robots-Tag", value: "noindex, follow" },
        ],
      },
      {
        source: "/ar/:path*",
        headers: [
          { key: "Content-Language", value: "ar" },
          { key: "X-Robots-Tag", value: "noindex, follow" },
        ],
      },
      {
        source: "/en",
        headers: [
          { key: "Content-Language", value: "en" },
          { key: "X-Robots-Tag", value: "noindex, follow" },
        ],
      },
      {
        source: "/en/:path*",
        headers: [
          { key: "Content-Language", value: "en" },
          { key: "X-Robots-Tag", value: "noindex, follow" },
        ],
      },
      {
        source: "/login",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/register",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/account",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/account/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      {
        source: "/go/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow, noarchive" }],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
