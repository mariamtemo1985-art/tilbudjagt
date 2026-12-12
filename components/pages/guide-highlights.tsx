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
      "Praktiske råd om tilbud, priser og smartere indkøb – samlet i vores guides.",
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
        slug: "julegaver-under-200-kr",
        kicker: "JUL",
        title: "Julegaver under 200 kr.: gode idéer og færre impulskøb",
        description:
          "Brug en liste, sammenlign kvalitet og regn fragt med, så gaven både passer og holder budgettet.",
        date: "28. november 2026",
      },
      {
        slug: "levering-for-jul-2026",
        kicker: "LEVERING",
        title: "Levering før jul 2026: undgå at gaven kommer for sent",
        description:
          "Der er ikke én fælles frist. Tjek butikkens egne datoer, lager og afhentningsmuligheder.",
        date: "28. november 2026",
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
        slug: "julegaver-under-200-kr",
        kicker: "CHRISTMAS",
        title: "Christmas gifts under DKK 200: good ideas and fewer impulse buys",
        description:
          "Use a list, compare quality and include shipping so the gift fits both the person and your budget.",
        date: "28 November 2026",
      },
      {
        slug: "levering-for-jul-2026",
        kicker: "DELIVERY",
        title: "Delivery before Christmas 2026: avoid a late gift",
        description:
          "There is no single deadline. Check the shop's own dates, stock and click-and-collect options.",
        date: "28 November 2026",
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
        slug: "julegaver-under-200-kr",
        kicker: "هدايا",
        title: "هدايا عيد الميلاد بأقل من 200 كرونة: أفكار جيدة وتجنب الشراء الاندفاعي",
        description:
          "استخدمي قائمة، وقارني الجودة، واحسبي الشحن، لتكون الهدية مناسبة وفي حدود الميزانية.",
        date: "28 نوفمبر 2026",
      },
      {
        slug: "levering-for-jul-2026",
        kicker: "التوصيل",
        title: "التوصيل قبل عيد الميلاد 2026: كيف تتجنبين وصول الهدية متأخرًا",
        description:
          "لا يوجد موعد نهائي واحد. تحققي من تواريخ المتجر والمخزون وخيار الاستلام من الفرع.",
        date: "28 نوفمبر 2026",
      },
    ],
  },
};

export default function GuideHighlights({ lang = "da" }: { lang?: Language }) {
  const copy = COPY[lang];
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
        {copy.cards.map((card) => (
          <article className="gh-card" key={card.slug}>
            <span className="gh-card-kicker">{card.kicker}</span>
            <h3>
              <a href={`${prefix}/guides/${card.slug}`}>{card.title}</a>
            </h3>
            <p>{card.description}</p>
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
