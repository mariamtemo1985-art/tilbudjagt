"use client";

import { ArrowRight, BookOpen } from "lucide-react";

type Language = "da" | "en" | "ar";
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
  en: {
    kicker: "GUIDES & NEWS",
    title: "New guides and news",
    intro:
      "Practical advice on deals, prices and smarter shopping – collected in our guides.",
    read: "Read guide",
    all: "See all guides",
    note: "Guides are currently published in Danish and Arabic.",
    cards: [
      {
        slug: "mobilabonnement-sammenlign",
        kicker: "MOBILE",
        title: "Compare mobile plans without paying too much",
        description:
          "Look at data, coverage, contract length and total price – not just the monthly discount.",
        date: "12 December 2026",
      },
      {
        slug: "hudpleje-rutine",
        kicker: "SKINCARE",
        title: "A simple skincare routine on a budget",
        description:
          "What you need and what you can skip – without buying the whole shelf.",
        date: "12 December 2026",
      },
      {
        slug: "brugt-elektronik-sikkert",
        kicker: "ELECTRONICS",
        title: "Buying used electronics safely",
        description:
          "A checklist for phones, computers and tablets before you pay.",
        date: "12 December 2026",
      },
    ],
  },
  ar: {
    kicker: "الأدلة والمقالات",
    title: "أدلة ومقالات جديدة",
    intro:
      "نصائح عملية عن العروض والأسعار والتسوق الذكي، جمعناها لك في مكان واحد.",
    read: "اقرأ الدليل",
    all: "كل الأدلة",
    cards: [
      {
        slug: "mobilabonnement-sammenlign",
        kicker: "الجوال",
        title: "قارن عروض الجوال دون أن تدفع أكثر من اللازم",
        description:
          "انظر إلى البيانات والتغطية ومدة الالتزام والسعر الإجمالي، وليس إلى الخصم الشهري فقط.",
        date: "12 ديسمبر 2026",
      },
      {
        slug: "hudpleje-rutine",
        kicker: "العناية بالبشرة",
        title: "روتين بسيط للعناية بالبشرة بميزانية محدودة",
        description:
          "ما تحتاجينه وما يمكنك تجنّبه، دون شراء الرف كله.",
        date: "12 ديسمبر 2026",
      },
      {
        slug: "brugt-elektronik-sikkert",
        kicker: "إلكترونيات",
        title: "شراء الإلكترونيات المستعملة بأمان",
        description:
          "قائمة فحص للهاتف والحاسوب والجهاز اللوحي قبل الدفع.",
        date: "12 ديسمبر 2026",
      },
    ],
  },
};

type LatestGuide = { slug: string; kicker: string; title: string; date: string };

export default function GuideHighlights({ lang = "da", guides }: { lang?: Language; guides?: LatestGuide[] }) {
  const copy = COPY[lang];
  const cards = guides && guides.length > 0 ? guides : copy.cards;
  const prefix = lang === "ar" ? "/ar" : "";
  const allHref = lang === "en" ? "/en/guides" : `${prefix}/guides`;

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
              <a href={`${prefix}/guides/${card.slug}`}>{card.title}</a>
            </h3>
            {(card as { description?: string }).description ? <p>{(card as { description?: string }).description}</p> : null}
            <div className="gh-card-foot">
              <span>{card.date}</span>
              <a href={`${prefix}/guides/${card.slug}`}>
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
