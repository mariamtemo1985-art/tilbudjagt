import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, ExternalLink, Tag } from "lucide-react";
import AdSlot from "@/components/AdSlot";
import CookieSettingsLink from "@/components/cookie-settings-link";
import SiteNav from "@/components/site-nav";
import {
  DEAL_CATEGORIES,
  getCategoryPresentation,
  getCategoryProducts,
  getCategoryTotal,
  getDealCategory,
} from "@/lib/deal-categories";
import { PRODUCTS_UPDATED } from "@/lib/products";
import { SITE_URL } from "@/lib/i18n";

type PageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return DEAL_CATEGORIES.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = getDealCategory(slug);
  if (!category) return { title: "Kategori ikke fundet" };
  const presentation = getCategoryPresentation(category);
  const url = `${SITE_URL}/tilbud/${category.slug}`;
  return {
    title: { absolute: presentation.title },
    description: presentation.lead,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "da_DK",
      title: presentation.title,
      description: presentation.description,
      url,
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: `${presentation.h1} på TilbudJagt.dk`,
        },
      ],
    },
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const category = getDealCategory(slug);
  if (!category) notFound();

  const products = getCategoryProducts(category, 12);
  const total = getCategoryTotal(category);
  const presentation = getCategoryPresentation(category);
  const url = `${SITE_URL}/tilbud/${category.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: presentation.title,
        description: presentation.description,
        url,
        inLanguage: "da-DK",
        isPartOf: { "@type": "WebSite", name: "TilbudJagt.dk", url: SITE_URL },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Forside", item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: "Tilbud",
            item: `${SITE_URL}/tilbud`,
          },
          { "@type": "ListItem", position: 3, name: category.h1, item: url },
        ],
      },
      {
        "@type": "ItemList",
        name: category.h1,
        numberOfItems: total,
        itemListElement: products.slice(0, 10).map((product, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: product.name,
          url: product.url,
        })),
      },
    ],
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: category.faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };

  return (
    <main lang="da" dir="ltr">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <header className="header wrap">
        <a className="brand" href="/">
          <span className="brand-mark">
            <Tag size={22} />
          </span>
          <span>
            Tilbud<span className="brand-accent">Jagt</span>
            <small>.dk</small>
          </span>
        </a>
        <SiteNav ariaLabel={presentation.h1}>
          <a href="/butikker">Butikker</a>
          <a href="/guides">Guides</a>
          <a href="/about.html">Om os</a>
        </SiteNav>
        <div className="header-actions">
          <a className="vip-btn" href="/vip">
            Tilbudsbrev
          </a>
        </div>
      </header>

      <section className="wrap category-hero">
        <p className="eyebrow">{presentation.mode === "single" ? `Produkter fra ${presentation.stores[0]}` : presentation.comparison ? "Priser fra partnerbutikker" : "Priser fra flere butikker"}</p>
        <h1>{presentation.h1}</h1>
        <p className="lead">{presentation.lead}</p>
        <p className="notice" role="note">
          <strong>Reklame:</strong> Linkene på denne side er affiliate-links. Hvis
          du køber via et link, kan TilbudJagt modtage en provision – prisen for
          dig er den samme. Priserne blev sidst hentet {PRODUCTS_UPDATED}.
        </p>
      </section>

      <section className="wrap category-intro">
        {presentation.intro.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </section>

      <section className="wrap category-intro" aria-labelledby="category-method">
        <h2 id="category-method">Sådan udvælger vi produkterne</h2>
        <p>
          Vi viser et begrænset udvalg på op til 12 varer for at gøre siden
          overskuelig og for at undgå et overdrevent antal produktlinks. Varerne
          kommer fra vores godkendte partnerfeeds og er sorteret efter den
          laveste pris, vi har data på. Det er ikke en rangliste over de bedste
          produkter, men et udgangspunkt for at vurdere modeller og
          størrelser.{presentation.mode === "single" ? ` Udvalget på denne side kommer fra ${presentation.stores[0]}, så der er ingen prissammenligning på tværs af butikker her.` : presentation.comparison ? " Priserne kan sammenlignes på tværs af de butikker, der leverer data til kategorien." : " Udvalget kommer fra flere butikker, men de samme modeller er ikke nødvendigvis tilgængelige hos dem alle."}
        </p>
        <p>
          Vi vælger ikke en vare som &quot;bedst&quot; ud fra en betalt placering.
          Hvis en butik eller et produkt ikke har et fungerende link og en
          godkendt aftale, viser vi det ikke i denne liste. Pris, lager og
          levering kan ændre sig, og derfor skal du altid åbne butikkens egen
          produktside, før du køber. Hvis du savner en bestemt model, kan du
          bruge søgningen på butikkens side eller se flere butikker i vores
          butiksoversigt.
        </p>
      </section>

      <section className="wrap category-products" aria-labelledby="category-products">
        <div className="section-title">
          <div>
            <p className="eyebrow">
              {presentation.mode === "single"
                ? `Priser fra ${presentation.stores[0]}`
                : presentation.comparison
                  ? "Sammenlign priser"
                  : "Priser fra flere butikker"}
            </p>
            <h2 id="category-products">
              {presentation.comparison ? "Produkter i kategorien" : "Udvalgte produkter"}
            </h2>
          </div>
          <span className="result-count">
            {total > products.length
              ? `Viser de ${products.length} billigste af ${total} varer`
              : `${total} varer i kategorien`}
          </span>
        </div>
        <p className="result-count">
          Sorteret efter laveste pris blandt de varer, vi har data på. Klik for
          at se den nyeste pris hos butikken.
        </p>
        <div className="product-grid">
          {products.map((product) => (
            <a
              key={product.id}
              className="product-card"
              href={product.url}
              target="_blank"
              rel="sponsored nofollow noopener noreferrer"
            >
              <span className="product-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={product.image} alt={product.name} loading="lazy" />
              </span>
              <span className="product-body">
                <span className="product-brand">
                  {product.brand || product.category}
                </span>
                <span className="product-name">{product.name}</span>
                <span className="product-price">
                  {product.price.toFixed(2).replace(".", ",")} kr.
                </span>
                <span className="product-store">
                  {product.store} <ExternalLink size={12} />
                </span>
              </span>
            </a>
          ))}
        </div>
        {products.length === 0 && (
          <p className="notice">
            Der er ingen produkter i denne kategori lige nu. Se butiksoversigten
            for at finde en anden butik.
          </p>
        )}
        <a className="product-more" href="/butikker">
          Se butiksoversigten <ArrowRight size={14} />
        </a>
      </section>

      <section className="wrap category-seo">
        <h2>Sådan vælger du</h2>
        <div className="category-tips">
          {category.tips
            .filter(
              (tip) =>
                !presentation.comparison ||
                !/sammenlign/i.test(`${tip.title} ${tip.body}`),
            )
            .map((tip) => (
            <div className="category-tip" key={tip.title}>
              <h3>{tip.title}</h3>
              <p>{tip.body}</p>
            </div>
          ))}
        </div>

        <h2>Ofte stillede spørgsmål</h2>
        <div className="faq-list">
          {category.faq
            .filter(
              (item) =>
                !presentation.comparison ||
                !/sammenlign/i.test(`${item.question} ${item.answer}`),
            )
            .map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>

        <h2>Relaterede sider</h2>
        <div className="related-links">
          {category.related.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label} <ArrowRight size={13} />
            </a>
          ))}
        </div>
      </section>

      <div className="wrap">
        <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_PRODUCTS} />
      </div>

      <footer className="footer">
        <div className="wrap footer-inner">
          <a className="brand footer-brand" href="/">
            <span className="brand-mark">
              <Tag size={20} />
            </span>
            <span>
              Tilbud<span className="brand-accent">Jagt</span>
              <small>.dk</small>
            </span>
          </a>
          <p className="footer-links">
            <a href="/butikker">Butikker</a> ·{" "}
            <a href="/guides">Guides</a> · <a href="/annoncering">Annoncering</a> ·{" "}
            <a href="/about.html">Om os</a> · <a href="/contact.html">Kontakt</a> ·{" "}
            <a href="/privacy.html">Privatliv</a> · <a href="/vilkaar.html">Vilkår</a> ·{" "}
            <a href="/cookies.html">Cookies</a> · <CookieSettingsLink />
          </p>
        <span>Ansvarlig redaktør: Mariam Sabri Temo</span>
        </div>
      </footer>
    </main>
  );
}
