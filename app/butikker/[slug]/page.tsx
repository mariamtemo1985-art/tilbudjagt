import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STORES, getStore } from "@/lib/stores";
import StoreDetail from "./store-detail";
import StoreSeoContent from "@/components/store-seo-content";
import {
  getStoreSeoContent,
  hasSubstantialStoreSeo,
} from "@/lib/store-seo-content";
import { getFallbackStoreSeoContent } from "@/lib/store-seo-fallback";
import { getStoreSeoContentEn } from "@/lib/store-seo-content-en";
import { getStoreSeoContentAr } from "@/lib/store-seo-content-ar";
import { POWER_LOCATIONS } from "@/lib/store-locations";
import { localeUrl } from "@/lib/i18n";
import { isIndexableStore } from "@/lib/indexable-stores";
import {
  getStoreDeepContent,
  mergeStoreDeepContent,
} from "@/lib/store-deep-content";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return STORES.map((store) => ({ slug: store.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const store = getStore(slug);
  if (!store) return { title: "Butik ikke fundet" };
  const url = `https://www.tilbudjagt.dk/butikker/${store.slug}`;
  const baseSeo =
    getStoreSeoContent(store.slug) ?? getFallbackStoreSeoContent(store);
  const seo = mergeStoreDeepContent(
    baseSeo,
    getStoreDeepContent(store.slug),
  );
  const title = seo.title;
  const description = seo.description;
  const hasEnglishContent = hasSubstantialStoreSeo(
    getStoreSeoContentEn(store.slug),
  );
  const hasArabicContent = hasSubstantialStoreSeo(
    getStoreSeoContentAr(store.slug),
  );
  const indexable = isIndexableStore(store.slug);
  const languages: Record<string, string> = {
    "da-DK": url,
    "x-default": url,
    ...(hasEnglishContent
      ? { en: localeUrl("en", `/butikker/${store.slug}`) }
      : {}),
    ...(hasArabicContent
      ? { ar: localeUrl("ar", `/butikker/${store.slug}`) }
      : {}),
  };
  return {
    title: { absolute: seo.title },
    description,
    alternates: {
      canonical: url,
      languages,
    },
    robots: {
      index: indexable,
      follow: true,
    },
    openGraph: {
      type: "website",
      title,
      description,
      url,
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: `${store.name} på TilbudJagt.dk`,
        },
      ],
    },
  };
}

export default async function StorePage({ params }: PageProps) {
  const { slug } = await params;
  const store = getStore(slug);
  if (!store) notFound();
  const url = `https://www.tilbudjagt.dk/butikker/${store.slug}`;
  const baseSeo =
    getStoreSeoContent(store.slug) ?? getFallbackStoreSeoContent(store);
  const seo = mergeStoreDeepContent(
    baseSeo,
    getStoreDeepContent(store.slug),
  );
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: seo.title,
    description: seo.description,
    url,
    inLanguage: "da-DK",
    dateModified: store.checkedAt,
    publisher: {
      "@type": "Organization",
      name: "TilbudJagt.dk",
      url: "https://www.tilbudjagt.dk/",
      logo: {
        "@type": "ImageObject",
        url: "https://www.tilbudjagt.dk/icon.png",
      },
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Forside",
          item: "https://www.tilbudjagt.dk/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Butikker",
          item: "https://www.tilbudjagt.dk/butikker",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: store.name,
          item: url,
        },
      ],
    },
  };
  const faqJsonLd = seo.faq.length >= 3
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: seo.faq.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      }
    : null;
  const storeJsonLd =
    store.slug === "power"
      ? {
          "@context": "https://schema.org",
          "@type": "Store",
          name: "POWER",
          url,
          image: "https://www.tilbudjagt.dk/og-image.png",
          department: POWER_LOCATIONS.map((location) => ({
            "@type": "Store",
            name: location.name,
            url: location.url,
            address: {
              "@type": "PostalAddress",
              streetAddress: location.streetAddress,
              postalCode: location.postalCode,
              addressLocality: location.addressLocality,
              addressCountry: "DK",
            },
            openingHoursSpecification: location.openingHours.map((hours) => ({
              "@type": "OpeningHoursSpecification",
              dayOfWeek: hours.days,
              opens: hours.opens,
              closes: hours.closes,
            })),
          })),
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      {storeJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(storeJsonLd) }}
        />
      )}
      <StoreDetail store={store} heading={seo.h1}>
        <StoreSeoContent
          storeName={store.name}
          slug={store.slug}
          content={seo}
        />
      </StoreDetail>
    </>
  );
}
