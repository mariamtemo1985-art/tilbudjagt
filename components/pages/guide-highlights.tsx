"use client";

import { ArrowRight, BookOpen } from "lucide-react";

type Language = "da";
type GuideCard = {
  slug: string;
  kicker: string;
  title: string;
  description: string;
  date: string;
};

const COPY: Record<
  Language,
  {
    kicker: string;
    title: string;
    intro: string;
    read: string;
    all: string;
    note?: string;
    cards: GuideCard[];
  }
> = {
  da: {
    kicker: "GUIDES & NYHEDER",
    title: "Nye guides og nyheder",
    intro:
      "Praktiske råd om tilbud, priser og smartere indkøb.",
    read: "Læs guide",
    all: "Se alle guides",
    cards: [
      {
        slug: "mobilabonnement-sammenlign",
        kicker: "MOBIL",
        title: "Sammenlign mobilabonnementer uden at betale for meget",
        description:
          "Se på data, dækning, binding og samlet pris – ikke kun på den månedlige rabat.",
        date: "12. december 2026",
      },
      {
        slug: "hudpleje-rutine",
        kicker: "PLEJE",
        title: "En enkel hudplejerutine på budget",
        description:
          "Det du har brug for, og det du kan springe over – uden at købe hele hylden.",
        date: "12. december 2026",
      },
      {
        slug: "brugt-elektronik-sikkert",
        kicker: "ELEKTRONIK",
        title: "Køb brugt elektronik sikkert",
        description:
          "Tjekliste til telefon, computer og tablet, før du betaler.",
        date: "12. december 2026",
      },
    ],
  },
    };

type LatestGuide = { slug: string; kicker: string; title: string; date: string };

export default function GuideHighlights({ lang = "da", guides }: { lang?: Language; guides?: LatestGuide[] }) {
  const copy = COPY[lang];
  const cards = guides && guides.length > 0 ? guides : copy.cards;
  const allHref = "/guides";

  return (
    <section className="wrap gh-section" id="guides-news" aria-labelledby="gh-title">
      <div className="gh-head">
        <div>
          <span className="gh-kicker">
            <BookOpen size={14} /> {copy.kicker}
          </span>
          <h2 className="gh-title" id="gh-title">
            {copy.title}
          </h2>
          <p className="gh-intro">{copy.intro}</p>
        </div>
        <a className="gh-all" href={allHref}>
          {copy.all} <ArrowRight size={14} />
        </a>
      </div>
      <div className="gh-grid">
        {cards.map((card) => (
          <article className="gh-card" key={card.slug}>
            <span className="gh-card-kicker">{card.kicker}</span>
            <h3>
              <a href={`/guides/${card.slug}`}>{card.title}</a>
            </h3>
            {(card as { description?: string }).description ? <p>{(card as { description?: string }).description}</p> : null}
            <div className="gh-card-foot">
              <span>{card.date}</span>
              <a href={`/guides/${card.slug}`}>
                {copy.read} <ArrowRight size={13} />
              </a>
            </div>
          </article>
        ))}
      </div>
      {copy.note && <p className="gh-note">{copy.note}</p>}
    </section>
  );
}
