"use client";

import { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";

export type GuideListItem = {
  slug: string;
  href: string;
  kicker: string;
  format: string;
  title: string;
  lead: string;
  meta: string;
  cover: string;
  seasonalPast?: boolean;
};

const COPY = {
  da: {
    label: "Søg i guides",
    placeholder: "Fx vask, luft eller elpris",
    all: "Alle emner",
    read: "Læs guiden",
    count: (shown: number, total: number) => `${shown} af ${total} guides`,
    empty: "Ingen guides matcher søgningen. Vælg «Alle emner» og prøv et kortere ord.",
  },
  en: {
    label: "Search the guides",
    placeholder: "E.g. laundry, air or electricity",
    all: "All topics",
    read: "Read the guide",
    count: (shown: number, total: number) => `${shown} of ${total} guides`,
    empty: "No guides match the search. Choose “All topics” and try a shorter word.",
  },
  ar: {
    label: "ابحث في الأدلة",
    placeholder: "مثلاً غسيل أو هواء أو كهرباء",
    all: "كل المواضيع",
    read: "اقرأ الدليل",
    count: (shown: number, total: number) => `${shown} من ${total} دليلاً`,
    empty: "لا توجد أدلة تطابق البحث. اختر «كل المواضيع» وجرّب كلمة أقصر.",
  },
} as const;

export default function GuidesListFilter({
  items,
  lang = "da",
}: {
  items: GuideListItem[];
  lang?: "da" | "en" | "ar";
}) {
  const t = COPY[lang];
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("all");
  const topics = useMemo(() => {
    const seen = new Map<string, string>();
    for (const item of items) if (item.kicker && !seen.has(item.kicker)) seen.set(item.kicker, item.kicker);
    return [...seen.keys()];
  }, [items]);
  const needle = q.trim().toLocaleLowerCase("da-DK");
  const shown = items.filter(
    (item) =>
      (topic === "all" || item.kicker === topic) &&
      (!needle ||
        `${item.title} ${item.lead} ${item.kicker}`
          .toLocaleLowerCase("da-DK")
          .includes(needle)),
  );

  return (
    <div className="guides-filter">
      <div className="guides-filter-bar" role="search">
        <label className="guides-search-label" htmlFor="guides-q">
          {t.label}
        </label>
        <input
          id="guides-q"
          type="search"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder={t.placeholder}
          autoComplete="off"
          maxLength={60}
        />
      </div>
      <div className="guides-topics" role="group" aria-label={t.all}>
        <button type="button" className={topic === "all" ? "selected" : ""} aria-pressed={topic === "all"} onClick={() => setTopic("all")}>
          {t.all}
        </button>
        {topics.map((k) => (
          <button key={k} type="button" className={topic === k ? "selected" : ""} aria-pressed={topic === k} onClick={() => setTopic(k)}>
            {k}
          </button>
        ))}
      </div>
      <p className="guides-filter-count" role="status">
        {t.count(shown.length, items.length)}
      </p>
      {shown.length === 0 ? (
        <p className="ps-empty-box">{t.empty}</p>
      ) : (
        <div className="guides-list">
          {shown.map((item) => (
            <article className="guide-card" id={item.slug} key={item.slug}>
              <a className="guide-card-cover" href={item.href} tabIndex={-1} aria-hidden="true">
                <img src={item.cover} alt="" width={800} height={450} loading="lazy" />
              </a>
              <div className="guide-card-body">
                <span className="guide-card-badges">
                  <span className="eyebrow">{item.kicker}</span>
                  <span className="guide-format">{item.format}</span>
                  {item.seasonalPast ? <span className="guide-season-past">Sæsonen er forbi</span> : null}
                </span>
                <h2>
                  <a href={item.href}>{item.title}</a>
                </h2>
                <p className="guide-lead">{item.lead}</p>
                <p className="guide-card-meta">{item.meta}</p>
                <a className="text-link" href={item.href}>
                  {t.read} <ArrowRight size={15} />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
