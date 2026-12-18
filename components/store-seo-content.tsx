import { INDEXABLE_STORE_SLUGS } from "@/lib/indexable-stores";
import type { StoreSeoContent as StoreSeoContentType } from "@/lib/store-seo-content";

type Props = {
  storeName: string;
  slug: string;
  content: StoreSeoContentType;
};

/** Generic links are shown once under the list instead of repeating in every store. */
const GENERIC_LINK_LABELS = new Set(["Alle butikker", "Guides"]);

export default function StoreSeoContent({
  storeName,
  slug,
  content,
}: Props) {
  const headingId = `store-seo-${slug}`;

  return (
    <section className="store-seo" aria-labelledby={headingId}>
      <div className="store-seo-block">
        <h2 id={headingId}>{`Om ${storeName}`}</h2>
        <p>{content.intro}</p>
      </div>

      {content.sections.map((section) => (
        <div className="store-seo-block" key={section.heading}>
          <h2>{section.heading}</h2>
          <p>{section.body}</p>
          {section.bullets && section.bullets.length > 0 && (
            <ul className="store-seo-list">
              {section.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          )}
        </div>
      ))}

      <div className="store-seo-block">
        <h2>{`Ofte stillede spørgsmål om ${storeName}`}</h2>
        <div className="store-seo-faq">
          {content.faq.map((item) => (
            <details key={item.question}>
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>

      <div className="store-seo-block">
        <h2>Relaterede butikker og kategorier</h2>
        <div className="store-seo-links">
          {content.related
            .filter((link) => !GENERIC_LINK_LABELS.has(link.label))
            .filter((link) => !(link.href.startsWith("/butikker/") && !INDEXABLE_STORE_SLUGS.has(link.href.split("/")[2])))
            .map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
                <span className="sr-only">
                  {link.href.startsWith("/butikker/") ? " (butiksside)" : " (kategori)"}
                </span>
              </a>
            ))}
        </div>
        <p className="store-seo-links-all">
          <a href="/butikker">Se alle butikker</a> · <a href="/guides">Se guides</a>
        </p>
      </div>
    </section>
  );
}
