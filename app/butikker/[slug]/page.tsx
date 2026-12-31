import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STORES, getStore } from "@/lib/stores";
import StoreDetail from "./store-detail";
import StoreSeoContent from "@/components/store-seo-content";
import { ACTIVE_COUPONS, COUPONS_CHECKED_AT } from "@/lib/coupons";
import { getStoreSeoContent } from "@/lib/store-seo-content";
import { getFallbackStoreSeoContent } from "@/lib/store-seo-fallback";
import { POWER_LOCATIONS } from "@/lib/store-locations";
import { isIndexableStore } from "@/lib/indexable-stores";
import { getDealsByStore } from "@/lib/deals";
import { getStoreEditorialNote } from "@/lib/store-editorial-notes";
import {
  getStoreDeepContent,
  mergeStoreDeepContent,
} from "@/lib/store-deep-content";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return STORES.filter((store) => isIndexableStore(store.slug)).map((store) => ({
    slug: store.slug,
  }));
}

// Any store without reviewed content has no detail route at all. This keeps
// the published pages and the sitemap at exactly the same set of URLs.
export const dynamicParams = false;
export const revalidate = 3600;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const store = getStore(slug);
  if (!store || !isIndexableStore(store.slug)) {
    return { title: "Butik ikke fundet", robots: { index: false, follow: true } };
  }
  const url = `https://www.tilbudjagt.dk/butikker/${store.slug}`;
  const baseSeo =
    getStoreSeoContent(store.slug) ?? getFallbackStoreSeoContent(store);
  const seo = mergeStoreDeepContent(
    baseSeo,
    getStoreDeepContent(store.slug),
  );
  const title = seo.title;
  const description = seo.description;
  const languages: Record<string, string> = {
    "da-DK": url,
    "x-default": url,
  };
  return {
    title: { absolute: seo.title },
    description,
    alternates: {
      canonical: url,
      languages,
    },
    robots: {
      index: true,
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
  // Only stores with reviewed, substantial content get a detail page.
  if (!isIndexableStore(store.slug)) notFound();
  const url = `https://www.tilbudjagt.dk/butikker/${store.slug}`;
  const storeDeals = getDealsByStore(store.slug, 3);
  // Expired codes are dropped by ACTIVE_COUPONS; each code shows its review date.
  const storeCoupons = ACTIVE_COUPONS.filter((coupon) => coupon.slug === store.slug);
  const dateModified =
    storeDeals.length > 0 ? storeDeals[0].checkedAt : store.checkedAt;
  const baseSeo =
    getStoreSeoContent(store.slug) ?? getFallbackStoreSeoContent(store);
  const seo = mergeStoreDeepContent(
    baseSeo,
    getStoreDeepContent(store.slug),
  );
  // The byline shows when we read the store's own pages (latest source visit),
  // not when the partner link was last checked; the table row is dated too.
  const sourceVisited = (baseSeo.sources ?? [])
    .map((source) => source.visited)
    .sort()
    .at(-1);
  // Round 18: written method block with real dates from our own data only.
  const dk = (value?: string | null) => {
    if (!value) return null;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}`;
  };
  const dkIso = (value?: string | null) =>
    value && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? `${value.slice(8, 10)}.${value.slice(5, 7)}.${value.slice(0, 4)}`
      : null;
  const readMethod = {
    infoSet: dk(store.checkedAt) ?? dkIso(sourceVisited),
    linkChecked: dk(store.checkedAt),
    pricesRead: storeDeals.length > 0 ? dk(storeDeals[0].checkedAt) : null,
    couponsReviewed: storeCoupons.length > 0 ? dkIso(COUPONS_CHECKED_AT) : null,
    shipping: seo.shipping ?? null,
    shippingSet: dkIso(seo.shipping?.set ?? null),
    editorialNote: getStoreEditorialNote(store.slug),
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: seo.title,
    description: seo.description,
    url,
    inLanguage: "da-DK",
    dateModified,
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
      <StoreDetail
        store={store}
        heading={seo.h1}
        storeDeals={storeDeals}
        storeCoupons={storeCoupons}
        couponsCheckedAt={COUPONS_CHECKED_AT}
        shipping={seo.shipping}
        sourceVisited={sourceVisited}
      >
        <StoreSeoContent
          storeName={store.name}
          slug={store.slug}
          content={seo}
          method={readMethod}
        />
      </StoreDetail>
    </>
  );
}
