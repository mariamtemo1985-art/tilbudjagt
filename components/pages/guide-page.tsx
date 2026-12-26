import type { Metadata } from "next";
import SiteHeader from "@/components/site-header";
import SiteFooter from "@/components/site-footer";
import GuidePricePicks, { pricePickStores } from "@/components/guide-price-picks";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Tag } from "lucide-react";
import { getGuide, getPublishedGuides } from "@/lib/guides";
import { localizeGuide } from "@/lib/guides-i18n";
import {
  getGuideCover,
  getGuideFormatLabel,
  GUIDE_AUTHOR,
} from "@/lib/guide-presentation";
import { getGuideSources } from "@/lib/guide-sources";
import { getStore, getStoreCategoryLabel } from "@/lib/stores";
import { isIndexableStore } from "@/lib/indexable-stores";
import { getStoreLogo } from "@/lib/store-logos";
import AdSlot from "@/components/AdSlot";
import ShareStoreButton from "@/components/ShareStoreButton";
import SiteNav from "@/components/site-nav";
import {
  danishArabicAlternates,
  localePath,
  localeUrl,
  type Locale,
} from "@/lib/i18n";

type PageProps = { params: Promise<{ slug: string }> };
type GuidePageProps = { slug: string; lang?: Locale };

export const dynamicParams = true;
export const revalidate = 3600;

export function generateStaticParams() {
  return getPublishedGuides().map((guide) => ({ slug: guide.slug }));
}

const COPY: Record<Locale, {
  navStores: string;
  navGuides: string;
  navContact: string;
  vip: string;
  allGuides: string;
  updated: string;
  readAlso: string;
  readGuide: string;
  share: string;
  seeStores: string;
  seeCoupons: string;
  readMore: string;
  relatedStoresTitle: string;
  visitStore: string;
  faqTitle: string;
  methodology: string;
  sourcesTitle: string;
  sourcesIntro: string;
  authorTitle: string;
  authorText: string;
  byline: string;
  disclaimer: string;
  footer: string;
  footerLinks: string;
}> = {
  da: {
    navStores: "Butikker",
    navGuides: "Guides",
    navContact: "Kontakt",
    vip: "Tilbudsbrev",
    allGuides: "Alle guides",
    updated: "Opdateret",
    readAlso: "Læs også",
    readGuide: "Læs guiden",
    share: "Del guiden",
    seeStores: "Se butikker",
    seeCoupons: "Se rabatkoder",
    readMore: "Læs flere guides",
    relatedStoresTitle: "Butikker, guiden nævner",
    visitStore: "Se butik",
    faqTitle: "Ofte stillede spørgsmål",
    methodology: "Sådan tjekker vi tilbud",
    sourcesTitle: "Kilder og videre læsning",
    sourcesIntro:
      "Guiden bygger på generel forbrugerinformation. Brug de officielle kilder nedenfor, når du skal kontrollere regler, rettigheder eller butikkens oplysninger.",
    authorTitle: "Om redaktøren",
    authorText:
      "Mariam er redaktør og ansvarlig udgiver af TilbudJagt. Hun skriver om tilbud, priser og forbrugerrettigheder. Vi retter fejl, når vi opdager dem.",
    byline: "Af Mariam, redaktør",
    disclaimer:
      "Guiden er generel forbrugerinformation og ikke personlig rådgivning. Kontroller altid pris, lager og vilkår hos butikken, før du køber.",
    footer: "Guiderne er generel forbrugerinformation, ikke personlig rådgivning.",
    footerLinks: "Footer links",
  },
  en: {
    navStores: "Stores",
    navGuides: "Guides",
    navContact: "Contact",
    vip: "Newsletter",
    allGuides: "All guides",
    updated: "Updated",
    readAlso: "Read also",
    readGuide: "Read the guide",
    share: "Share guide",
    seeStores: "See stores",
    seeCoupons: "See coupon codes",
    readMore: "Read more guides",
    relatedStoresTitle: "Stores to compare",
    visitStore: "View store",
    faqTitle: "Frequently asked questions",
    methodology: "How we check offers",
    sourcesTitle: "Sources and further reading",
    sourcesIntro:
      "This guide is general consumer information. Use the official sources below to check rules, rights or a store's own information.",
    authorTitle: "About the editorial team",
    authorText:
      "The TilbudJagt editorial team writes about offers, prices and consumer rights. The responsible publisher is Mariam. We correct mistakes when we find them.",
    byline: "By the TilbudJagt editorial team",
    disclaimer:
      "This guide is general consumer information, not personal advice. Always check price, stock and terms with the store before buying.",
    footer: "The guides are general consumer information, not personal advice.",
    footerLinks: "Footer links",
  },
  ar: {
    navStores: "المتاجر",
    navGuides: "الأدلة",
    navContact: "اتصل بنا",
    vip: "النشرة البريدية",
    allGuides: "كل الأدلة",
    updated: "آخر تحديث",
    readAlso: "اقرأ أيضًا",
    readGuide: "اقرأ الدليل",
    share: "شارك الدليل",
    seeStores: "شاهد المتاجر",
    seeCoupons: "شاهد أكواد الخصم",
    readMore: "اقرأ المزيد من الأدلة",
    relatedStoresTitle: "متاجر يمكنك مقارنتها",
    visitStore: "شاهد المتجر",
    faqTitle: "الأسئلة الشائعة",
    methodology: "كيف نتحقق من العروض",
    sourcesTitle: "المصادر وقراءات إضافية",
    sourcesIntro:
      "هذا الدليل معلومات عامة للمستهلك. استخدم المصادر الرسمية أدناه للتحقق من القواعد أو الحقوق أو معلومات المتجر نفسه.",
    authorTitle: "عن فريق التحرير",
    authorText:
      "يكتب فريق تحرير TilbudJagt عن العروض والأسعار وحقوق المستهلك. الناشر المسؤول هو مريم صبري تيمو. ونصحح الأخطاء عندما نكتشفها.",
    byline: "بقلم فريق تحرير TilbudJagt",
    disclaimer:
      "هذا الدليل معلومات عامة للمستهلك وليس نصيحة شخصية. تحقق دائمًا من السعر والتوفر والشروط عند المتجر قبل الشراء.",
    footer: "الأدلة معلومات عامة للمستهلك وليست نصيحة شخصية.",
    footerLinks: "روابط الفوتر",
  },
};

function guideHref(lang: Locale, slug: string) {
  return lang === "da" ? `/guides/${slug}` : localePath(lang, `/guides/${slug}`);
}
function contentHref(lang: Locale, href: string) {
  // Absolute URLs (external sources), mailto/tel links and in-page anchors are used as-is;
  // only site-internal paths may get the locale prefix.
  if (/^(?:https?:)?\/\//i.test(href) || /^(?:mailto:|tel:|#)/i.test(href)) return href;
  if (href.endsWith(".html")) return href;
  return localePath(lang, href);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (!guide) return { title: "Guide ikke fundet" };
  const url = `https://www.tilbudjagt.dk/guides/${guide.slug}`;
  const published = guide.publishAt;
  const ogPng = join(process.cwd(), "public", "guides", `og-${guide.slug}.png`);
  const ogImage = existsSync(ogPng) ? `https://www.tilbudjagt.dk/guides/og-${guide.slug}.png` : "https://www.tilbudjagt.dk/og-image.png";
  return {
    title: guide.title,
    description: guide.description,
    alternates: {
      canonical: url,
      languages: danishArabicAlternates(`/guides/${guide.slug}`),
    },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url,
      images: [{ url: ogImage, width: 1200, height: 630, alt: guide.title }],
      ...(published ? { publishedTime: published } : {}),
      
    },
  };
}

export default async function GuidePage({ slug, lang = "da" }: GuidePageProps) {
  const source = getGuide(slug);
  if (!source) notFound();
  const guide = localizeGuide(source, lang);
  const t = COPY[lang];
  const cover = getGuideCover(guide);
  const guideSources = getGuideSources(guide.slug);
  const home = localePath(lang, "/");
  const guidesPath = localePath(lang, "/guides");
  const homeUrl = localeUrl(lang, "/");
  const guidesUrl = localeUrl(lang, "/guides");
  const url = localeUrl(lang, `/guides/${guide.slug}`);
  const published = guide.publishAt;
  // «Læs også» must be useful for the visitor: same topic first, then guides
  // this one already links to, then the rest. Deterministic, no tracking.
  const sectionLinks = (guide.sections ?? [])
    .flatMap((section) => section.links ?? [])
    .map((link) => link.href.replace(/^\/guides\//, "").split(/[?#]/)[0]);
  const rank = (item: (typeof guide)) =>
    item.kicker === guide.kicker ? 0 : sectionLinks.includes(item.slug) ? 1 : 2;
  const related = getPublishedGuides()
    .filter((item) => item.slug !== guide.slug)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 3)
    .map((item) => localizeGuide(item, lang));
  // The gift guide's store box must name only stores the guide shows: its
  // price table is feed-driven, so the slugs come from the same picks.
  const relatedStoreSlugs = Array.from(
    new Set(
      guide.pricePicks?.length
        ? pricePickStores(guide.pricePicks.flatMap((table) => table.picks))
        : (guide.relatedStores ?? []),
    ),
  );
  const faqJsonLd = guide.faq?.length
    ? [
        {
          "@type": "FAQPage",
          mainEntity: guide.faq.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        },
      ]
    : [];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: guide.title,
        description: guide.description,
        datePublished: published,

        inLanguage: lang === "ar" ? "ar" : "da-DK",
        image: `https://www.tilbudjagt.dk${cover.src}`,
        author: {
          "@type": "Person",
          name: GUIDE_AUTHOR.name,
          jobTitle: "Redaktør",
          url: "https://www.tilbudjagt.dk/redaktion",
          worksFor: {
            "@type": "Organization",
            "@id": "https://www.tilbudjagt.dk/#organization",
            name: "TilbudJagt.dk",
            url: "https://www.tilbudjagt.dk/",
          },
        },
        editor: {
          "@type": "Organization",
          "@id": "https://www.tilbudjagt.dk/#organization",
          name: "TilbudJagt.dk",
          url: "https://www.tilbudjagt.dk/",
        },
        isAccessibleForFree: true,
        publisher: {
          "@type": "Organization",
          name: "TilbudJagt.dk",
          url: "https://www.tilbudjagt.dk/",
          logo: { "@type": "ImageObject", url: "https://www.tilbudjagt.dk/icon.png" },
        },
        mainEntityOfPage: url,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: lang === "ar" ? "الرئيسية" : "Forside",
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: lang === "ar" ? "الأدلة" : "Guides",
            item: guidesUrl,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: guide.title,
            item: url,
          },
        ],
      },
      ...faqJsonLd,
    ],
  };

  return (
    <main lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteHeader />
      <article className="wrap guide-article">
        <a className="text-link" href={guidesPath}>
          <ArrowLeft size={15} /> {t.allGuides}
        </a>
        <span className="eyebrow muted"><BookOpen size={14} /> {guide.kicker}</span>
        <span className="guide-format">{getGuideFormatLabel(guide, lang)}</span>
        <h1>{guide.title}</h1>
        <p className="guide-article-lead">{guide.lead}</p>
        <p className="guide-updated">
          <a href={GUIDE_AUTHOR.page}>{GUIDE_AUTHOR.byline[lang]}</a> · {t.updated} {guide.updated}
        </p>
        <figure className="guide-cover">
          <img src={cover.src} alt={cover.alt} width={800} height={450} />
        </figure>
        <p className="affiliate-note">
          <strong>{lang === "ar" ? "روابط تسويقية:" : lang === "en" ? "Affiliate links:" : "Reklamelinks:"}</strong>{" "}
          {lang === "ar"
            ? "بعض الروابط في هذا الدليل روابط تسويقية. إذا اشتريت عبرها فقد تحصل TilbudJagt على عمولة، وسعرك لا يتغير."
            : lang === "en"
              ? "Some links in this guide are affiliate links. If you buy through them, TilbudJagt may receive a commission; your price stays the same."
              : "Nogle links i denne guide er affiliate-links. Hvis du køber via dem, kan TilbudJagt modtage en provision – din pris ændres ikke."}
        </p>
        {guide.sections.length >= 4 && (
          <nav className="guide-toc" aria-label="Indhold">
            <strong>Indhold</strong>
            <ol>
              {guide.sections.map((section, index) => (
                <li key={section.heading}>
                  <a href={`#afsnit-${index + 1}`}>{section.heading}</a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="guide-share">
          <ShareStoreButton
            name={guide.title}
            url={url}
            label={t.share}
            text={`${t.readGuide}: ${guide.title} – TilbudJagt.dk`}
            ariaLabel={`${t.readGuide}: ${guide.title}`}
          />
        </div>
        {guide.sections.map((section, index) => (
          <section key={section.heading} id={`afsnit-${index + 1}`}>
            <h2>{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)}>{paragraph}</p>
            ))}
            {(guide.pricePicks ?? [])
              .filter((table) => table.afterSection === index)
              .map((table) => (
                <GuidePricePicks key={table.caption} caption={table.caption} picks={table.picks} />
              ))}
            {section.links && section.links.length > 0 && (
              <p className="guide-section-links">
                {section.links.map((link) => (
                  <a className="text-link" href={contentHref(lang, link.href)} key={link.href}>
                    {link.label} <ArrowRight size={15} />
                  </a>
                ))}
              </p>
            )}
          </section>
        ))}
        {guide.faq && guide.faq.length > 0 && (
          <section className="guide-faq">
            <h2>{t.faqTitle}</h2>
            {guide.faq.map((item) => (
              <details key={item.question}>
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </section>
        )}
        {relatedStoreSlugs.length > 0 && (
          <section className="guide-related-stores">
            <h2>{t.relatedStoresTitle}</h2>
            <div className="store-grid">
              {relatedStoreSlugs.map((storeSlug) => {
                const store = getStore(storeSlug);
                if (!store) return null;
                const logo = getStoreLogo(storeSlug);
                const detailPage = isIndexableStore(storeSlug);
                const affiliate = !detailPage && store.status === "partner" && Boolean(store.affiliateUrl);
                const href = detailPage
                  ? localePath(lang, `/butikker/${store.slug}`)
                  : store.affiliateUrl || store.website;
                return (
                  <a
                    className="store-card"
                    href={href}
                    key={storeSlug}
                    {...(detailPage
                      ? {}
                      : { target: "_blank", rel: affiliate ? "sponsored nofollow noopener noreferrer" : "nofollow noopener noreferrer" })}
                    {...(affiliate ? { "data-affiliate": "1" } : {})}
                  >
                    <span className="store-card-main">
                      <span className={logo ? "store-avatar store-avatar-logo" : "store-avatar"}>
                        {logo ? (
                          <img src={logo} alt="" />
                        ) : (
                          store.name.slice(0, 2).toUpperCase()
                        )}
                      </span>
                      <span className="store-card-body">
                        <strong>{store.name}</strong>
                        <small>{getStoreCategoryLabel(store, lang)}</small>
                      </span>
                    </span>
                    <span className="store-card-info">
                      {t.visitStore}
                      {affiliate ? <span className="tj-reklamelink">Reklamelink</span> : null}
                    </span>
                  </a>
                );
              })}
            </div>
          </section>
        )}
        <section className="guide-sources">
          <h2>{t.sourcesTitle}</h2>
          <p>{t.sourcesIntro}</p>
          <ul>
            {guideSources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer" aria-label={`${source.label} – ekstern kilde, åbnes i ny fane`}>
                  {source.label}
                </a>
                {source.visited ? (
                  <span className="guide-source-visited" data-source-visited={source.visited}>
                    {" "}· Kilde besøgt {new Date(source.visited + "T12:00:00+01:00").toLocaleDateString("da-DK", { day: "numeric", month: "long", year: "numeric" })}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
        <section className="guide-author">
          <h2>{t.authorTitle}</h2>
          <p>{t.authorText}</p>
          <a className="text-link" href="/redaktion">
            {t.methodology} <ArrowRight size={15} />
          </a>
        </section>
        <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_GUIDES} />
        <p className="guide-disclaimer">{t.disclaimer}</p>
        <div className="guide-article-cta">
          <a className="partner-cta" href={`${home}#butikker`}>
            {t.seeStores} <ArrowRight size={16} />
          </a>
          <a className="store-card-info" href={localePath(lang, "/rabatkoder")}>
            {t.seeCoupons}
          </a>
          {guide.slug !== "saadan-tjekker-vi-tilbud" && (
            <a
              className="store-card-info"
              href="/redaktion"
            >
              {t.methodology}
            </a>
          )}
          <a className="store-card-info" href={guidesPath}>
            {t.readMore}
          </a>
        </div>
      </article>
      {related.length > 0 && (
        <section className="wrap related-guides">
          <h2>{t.readAlso}</h2>
          <div className="guides-list">
            {related.map((item) => (
              <article className="guide-card" key={item.slug}>
                <a
                  className="guide-card-cover"
                  href={guideHref(lang, item.slug)}
                  tabIndex={-1}
                  aria-hidden="true"
                >
                  <img
                    src={getGuideCover(item).src}
                    alt=""
                    width={800}
                    height={450}
                    loading="lazy"
                  />
                </a>
                <div className="guide-card-body">
                  <span className="guide-card-badges">
                    <span className="eyebrow">{item.kicker}</span>
                    <span className="guide-format">{getGuideFormatLabel(item, lang)}</span>
                  </span>
                  <h2>
                    <a href={guideHref(lang, item.slug)}>{item.title}</a>
                  </h2>
                  <p className="guide-lead">{item.lead}</p>
                  <a className="text-link" href={guideHref(lang, item.slug)}>
                    {t.readGuide} <ArrowRight size={15} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      <SiteFooter />
    </main>
  );
}
