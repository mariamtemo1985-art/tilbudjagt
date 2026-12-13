import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./auth.css";
import "./submit.css";
import { Analytics } from "@vercel/analytics/next";
import SiteTranslator from "@/components/site-translator";
import AnalyticsScripts from "@/components/AnalyticsScripts";
import ConsentBanner from "@/components/ConsentBanner";
import AffiliateLinkGuard from "@/components/AffiliateLinkGuard";
import { languageAlternates } from "@/lib/i18n";

const SITE = "https://www.tilbudjagt.dk";
const OG_IMAGE = "/og-image.png";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "TilbudJagt.dk – Find de bedste tilbud i Danmark",
    template: "%s | TilbudJagt.dk",
  },
  description:
    "Find, gem og del gode tilbud fra danske butikker. Sammenlign kampagner og opdag nye besparelser på TilbudJagt.dk.",
  applicationName: "TilbudJagt",
  alternates: {
    canonical: "/",
    languages: languageAlternates("/"),
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
  openGraph: {
    type: "website",
    locale: "da_DK",
    siteName: "TilbudJagt.dk",
    title: "TilbudJagt.dk – Find de bedste tilbud",
    description: "Opdag og del aktuelle tilbud fra danske butikker.",
    url: SITE,
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "TilbudJagt.dk – Find gode tilbud i Danmark",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "TilbudJagt.dk – Find de bedste tilbud",
    description: "Opdag og del aktuelle tilbud fra danske butikker.",
    images: [OG_IMAGE],
  },
  robots: { index: true, follow: true },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1712" },
  ],
};

const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      url: `${SITE}/`,
      name: "TilbudJagt.dk",
      description:
        "Find, gem og del gode tilbud fra danske butikker. Sammenlign kampagner og opdag nye besparelser på TilbudJagt.dk.",
      inLanguage: "da-DK",
      publisher: { "@id": `${SITE}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${SITE}/produkter?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${SITE}/#organization`,
      name: "TilbudJagt.dk",
      url: `${SITE}/`,
      logo: {
        "@type": "ImageObject",
        url: `${SITE}/icon.png`,
      },
      email: "support@tilbudjagt.dk",
      description:
        "Dansk tilbuds- og butiksoversigt med redaktionelle guides og tydelig angivelse af kommercielle partnerlinks.",
      areaServed: {
        "@type": "Country",
        name: "Denmark",
      },
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "support@tilbudjagt.dk",
        availableLanguage: ["Danish", "English", "Arabic"],
        areaServed: "DK",
      },
    },
  ],
};

const languageBootstrap = `(function(){try{var p=location.pathname;var l=p==='/en'||p.indexOf('/en/')===0?'en':p==='/ar'||p.indexOf('/ar/')===0?'ar':localStorage.getItem('tilbudjagt_lang')||(document.cookie.match(/(?:^|; )tilbudjagt_lang=([^;]+)/)||[])[1]||'da';if(l==='ar'||l==='en'){document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';document.documentElement.setAttribute('translate','no');document.documentElement.classList.add('notranslate');var m=document.querySelector('meta[name=\"google\"]');if(!m){m=document.createElement('meta');m.name='google';m.content='notranslate';document.head.appendChild(m);}}}catch(e){}})();`;
const consentDefaults = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="da">
      <head>
        <meta name="google-adsense-account" content="ca-pub-6832134002041834" />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6832134002041834"
          crossOrigin="anonymous"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: languageBootstrap }} />
        <script dangerouslySetInnerHTML={{ __html: consentDefaults }} />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
        />
        {children}
        <SiteTranslator />
        <Analytics />
        <AnalyticsScripts />
        <ConsentBanner />
        <AffiliateLinkGuard />
      </body>
    </html>
  );
}
