"use client";

import { useEffect, useRef, useState } from "react";
import {
  OPEN_CONSENT_EVENT,
  readConsent,
  saveConsent,
  type ConsentChoice,
} from "@/lib/consent";

type Lang = "da" | "en" | "ar";

const COPY: Record<
  Lang,
  {
    title: string;
    body: string;
    accept: string;
    necessary: string;
    customize: string;
    analytics: string;
    analyticsDesc: string;
    marketing: string;
    marketingDesc: string;
    necessaryTitle: string;
    necessaryDesc: string;
    save: string;
    more: string;
    settings: string;
  }
> = {
  da: {
    title: "Vi bruger cookies",
    body: "Nødvendige cookies får siden til at virke. Statistik og partnerlinks kræver dit valg. Annoncer indlæses ikke før AdSense-godkendelse og aktiv samtykkeløsning.",
    accept: "Accepter alle",
    necessary: "Afvis alle",
    customize: "Indstillinger",
    analytics: "Statistik",
    analyticsDesc: "Google Analytics og Microsoft Clarity hjælper os med at forstå, hvordan siden bruges.",
    marketing: "Markedsføring",
    marketingDesc: "Bruges kun til at måle partnerlinks efter dit valg.",
    necessaryTitle: "Nødvendige",
    necessaryDesc: "Kræves for at siden og dine valg fungerer. Kan ikke slås fra.",
    save: "Gem valg",
    more: "Cookiepolitik",
    settings: "Cookieindstillinger",
  },
  en: {
    title: "We use cookies",
    body: "Necessary cookies keep the site working. Analytics and partner links require your choice. Ads do not load before AdSense approval and an active consent solution.",
    accept: "Accepter alle",
    necessary: "Afvis alle",
    customize: "Indstillinger",
    analytics: "Analytics",
    analyticsDesc: "Google Analytics and Microsoft Clarity help us understand how the site is used.",
    marketing: "Marketing",
    marketingDesc: "Used only to measure partner links after your choice.",
    necessaryTitle: "Necessary",
    necessaryDesc: "Required for the site and your choices to work. Always on.",
    save: "Save choices",
    more: "Cookie policy",
    settings: "Cookie settings",
  },
  ar: {
    title: "نستخدم ملفات تعريف الارتباط",
    body: "الملفات الضرورية تُبقي الموقع يعمل. الإحصاء وروابط الشركاء بحاجة إلى اختيارك. لا تُحمّل الإعلانات قبل اعتماد AdSense وتفعيل حل الموافقة.",
    accept: "Accepter alle",
    necessary: "Afvis alle",
    customize: "Indstillinger",
    analytics: "الإحصاء",
    analyticsDesc: "يساعدنا Google Analytics وMicrosoft Clarity على فهم طريقة استخدام الموقع.",
    marketing: "التسويق",
    marketingDesc: "يُستخدم فقط لقياس روابط الشركاء بعد اختيارك.",
    necessaryTitle: "ضروري",
    necessaryDesc: "مطلوب لعمل الموقع وحفظ اختياراتك، ولا يمكن تعطيله.",
    save: "حفظ الاختيار",
    more: "سياسة الكوكيز",
    settings: "إعدادات الكوكيز",
  },
};

function readLang(): Lang {
  // Danish only. The English and Arabic routes redirect to the Danish
  // homepage, so the consent banner must not resurrect an old language
  // choice from localStorage.
  return "da";
}

export default function ConsentBanner() {
  const [choice, setChoice] = useState<ConsentChoice | null>(null);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [lang, setLang] = useState<Lang>("da");
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const stored = readConsent();
    setChoice(stored);
    if (stored) setOpen(false);
    if (stored) {
      setAnalytics(stored.analytics);
      setMarketing(stored.marketing);
    }
    // Let the hero paint first. The banner remains accessible immediately
    // afterwards, but no longer becomes the largest late-painted element.
    const readyTimer = window.setTimeout(() => setReady(true), stored ? 0 : 700);
    const syncLang = () => setLang(readLang());
    syncLang();
    const openSettings = () => {
      const current = readConsent();
      setChoice(current);
      setAnalytics(current?.analytics ?? false);
      setMarketing(current?.marketing ?? false);
      setExpanded(true);
      setOpen(true);
    };
    window.addEventListener("tilbudjagt:langchange", syncLang);
    window.addEventListener("storage", syncLang);
    window.addEventListener(OPEN_CONSENT_EVENT, openSettings);
    return () => {
      window.clearTimeout(readyTimer);
      window.removeEventListener("tilbudjagt:langchange", syncLang);
      window.removeEventListener("storage", syncLang);
      window.removeEventListener(OPEN_CONSENT_EVENT, openSettings);
    };
  }, []);

  useEffect(() => {
    if (!ready || !open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        setExpanded(false);
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const nodes = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input:not(:disabled)"));
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, open, expanded]);

  if (!ready) return null;

  const t = COPY[lang];
  const decide = (a: boolean, m: boolean) => {
    const saved = saveConsent(a, m);
    setChoice(saved);
    setAnalytics(a);
    setMarketing(m);
    setOpen(false);
    setExpanded(false);
  };

  if (!open) {
    return (
      <button
        type="button"
        className="tj-consent-fab"
        aria-label={t.settings}
        title={t.settings}
        onClick={() => setOpen(true)}
      >
        <span aria-hidden="true">🍪</span>
      </button>
    );
  }

  return (
    <section
      ref={dialogRef}
      className="tj-consent"
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
    >
      <button ref={closeRef} type="button" className="tj-consent-close" aria-label="Luk cookiebanner" title="Luk" onClick={() => { setOpen(false); setExpanded(false); }}>×</button>
      <h2 className="tj-consent-title">{t.title}</h2>
      <p className="tj-consent-body">
        {t.body}{" "}
        <a href="/cookies.html" className="tj-consent-link">
          {t.more}
        </a>
      </p>

      {expanded && (
        <div className="tj-consent-options">
          <div className="tj-consent-row">
            <div>
              <strong>{t.necessaryTitle}</strong>
              <p>{t.necessaryDesc}</p>
            </div>
            <input type="checkbox" checked disabled aria-label={t.necessaryTitle} />
          </div>
          <div className="tj-consent-row">
            <div>
              <strong>{t.analytics}</strong>
              <p>{t.analyticsDesc}</p>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(event) => setAnalytics(event.target.checked)}
              aria-label={t.analytics}
            />
          </div>
          <div className="tj-consent-row">
            <div>
              <strong>{t.marketing}</strong>
              <p>{t.marketingDesc}</p>
            </div>
            <input
              type="checkbox"
              checked={marketing}
              onChange={(event) => setMarketing(event.target.checked)}
              aria-label={t.marketing}
            />
          </div>
        </div>
      )}

      <div className={`tj-consent-actions${expanded ? " tj-consent-actions-save" : ""}`}>
        {expanded ? (
          <button
            type="button"
            className="tj-consent-btn tj-consent-btn-primary"
            onClick={() => decide(analytics, marketing)}
          >
            {t.save}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="tj-consent-btn tj-consent-btn-primary"
              onClick={() => decide(true, true)}
            >
              {t.accept}
            </button>
            <button
              type="button"
              className="tj-consent-btn"
              onClick={() => decide(false, false)}
            >
              {t.necessary}
            </button>
            <button
              type="button"
              className="tj-consent-btn"
              onClick={() => setExpanded(true)}
            >
              {t.customize}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
