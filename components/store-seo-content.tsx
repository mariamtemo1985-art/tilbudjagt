import { INDEXABLE_STORE_SLUGS } from "@/lib/indexable-stores";
import ReadMethod, { type ReadMethodProps } from "@/components/read-method";
import type { StoreSeoContent as StoreSeoContentType } from "@/lib/store-seo-content";

type Props = {
  storeName: string;
  slug: string;
  content: StoreSeoContentType;
  /** Round 18: written method block (compare, discount, dates, shipping, note). */
  method?: Omit<ReadMethodProps, "kind" | "name">;
};

/** Generic links are shown once under the list instead of repeating in every store. */
const GENERIC_LINK_LABELS = new Set(["Alle butikker", "Guides"]);

function formatVisited(value: string) {
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("da-DK", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export default function StoreSeoContent({
  storeName,
  slug,
  content,
  method,
}: Props) {
  const headingId = `store-seo-${slug}`;

  return (
    <section className="store-seo" aria-labelledby={headingId}>
      {method && <ReadMethod kind="store" name={storeName} {...method} />}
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

      {content.sources && content.sources.length > 0 && (
        <div className="store-seo-block">
          <h2>Kilder</h2>
          <p>
            Kilderne er butikkens egne sider, som vi selv har besøgt. Datoen
            viser, hvornår vi besøgte dem; priser og vilkår kan ændre sig.
          </p>
          <ul className="store-seo-list">
            {content.sources.map((source) => (
              <li key={source.url}>
                {source.label}:{" "}
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  {source.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                </a>{" "}
                <time dateTime={source.visited}>besøgt {formatVisited(source.visited)}</time>
              </li>
            ))}
          </ul>
        </div>
      )}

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
