export const SITE_URL = "https://www.tilbudjagt.dk";

/** TilbudJagt.dk is Danish only (decision 29 Dec 2026). No English/Arabic copies. */
export type Locale = "da";

export const LOCALES: Locale[] = ["da"];

export const LOCALE_HTML_LANG: Record<Locale, string> = { da: "da-DK" };

export const LOCALE_OG_LOCALE: Record<Locale, string> = { da: "da_DK" };

export function isLocale(value: string | undefined): value is Locale {
  return value === "da";
}

export function localePrefix(_locale: Locale): "" {
  return "";
}

/** Path for a locale. Danish lives at the root; /en and /ar are retired. */
export function localePath(_locale: Locale, path: string): string {
  return path.startsWith("/") ? path : `/${path}`;
}

/** Absolute URL for a locale. */
export function localeUrl(locale: Locale, path: string): string {
  return `${SITE_URL}${localePath(locale, path)}`;
}

/** hreflang map: Danish only. */
export function languageAlternates(path: string): Record<string, string> {
  return {
    "da-DK": localeUrl("da", path),
    "x-default": localeUrl("da", path),
  };
}

export function danishArabicAlternates(path: string): Record<string, string> {
  return languageAlternates(path);
}

export const PAGE_META: Record<
  "home" | "stores" | "products" | "coupons" | "guides",
  Record<Locale, { title: string; description: string }>
> = {
  home: {
    da: {
      title: "TilbudJagt.dk – Find udvalgte tilbud fra danske butikker",
      description:
        "Find, gem og del gode tilbud fra danske butikker. Sammenlign kampagner og opdag nye besparelser på TilbudJagt.dk.",
    },
          },
  stores: {
    da: {
      title: "Butikker – find danske butikker",
      description:
        "Søg blandt danske butikker på navn eller kategori. Se hvilke butikker der er godkendte partnere, og hvilke der kun er direkte links.",
    },
          },
  products: {
    da: {
      title: "Produkter og priser – aktuelle varer",
      description:
        "Se aktuelle produkter og priser fra godkendte partnerbutikker. Søg efter vare, brand eller kategori og se prisen direkte hos butikken.",
    },
          },
  coupons: {
    da: {
      title: "Rabatkoder og aktuelle tilbud",
      description:
        "Officielle rabatkoder og aktuelle nedsatte produkter fra danske partnerbutikker. Kopier koden og shop direkte hos butikken.",
    },
          },
  guides: {
    da: {
      title: "Guides – sådan vurderer du et tilbud",
      description:
        "Praktiske guides fra TilbudJagt: gennemskue falske tilbud, sammenligne dagligvarepriser, vurdere elektronik og forstå affiliate-links.",
    },
          },
};
