"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  OPEN_CONSENT_EVENT,
  readConsent,
  saveConsent,
  type ConsentChoice,
} from "@/lib/consent";
import { openTcfCmp, tcfApiPresent, waitForTcfApi } from "@/lib/tcf";

type Lang = "da";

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
    body: "Nødvendige cookies får siden til at virke. Statistik og markedsføring bruges kun, hvis du accepterer. Partnerlinks åbnes direkte uden sporing, indtil du accepterer.",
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
    };

function readLang(): Lang {
  // Danish only. The English and Arabic routes redirect to the Danish
  // homepage, so the consent banner must not resurrect an old language
  // choice from localStorage.
  return "da";
}

export default function ConsentBanner() {
  const [choice, setChoice] = useState<ConsentChoice | null>(null);
  const [ready] = useState(true);
  const [open, setOpen] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [lang, setLang] = useState<Lang>("da");
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  const [tcfMode, setTcfMode] = useState(false);

  const openSettings = useCallback(() => {
    // Round 18: with a Google-certified TCF CMP the CMP's own message is the
    // settings screen; the first-party banner never shows alongside it.
    if (tcfApiPresent() && openTcfCmp()) return;
    const current = readConsent();
    setChoice(current);
    setAnalytics(current?.analytics ?? false);
    setMarketing(current?.marketing ?? false);
    setExpanded(true);
    setOpen(true);
  }, []);

  useEffect(() => {
    // A CMP can register a moment after load; when it does, step aside.
    let alive = true;
    if (tcfApiPresent()) setTcfMode(true);
    void waitForTcfApi(3000).then((present) => {
      if (alive && present) setTcfMode(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    // Round 19: effects only run after React hydration, so this tells
    // public/js/affiliate-guard.js that it may rewrite link labels now
    // (rewriting before hydration causes React hydration text errors).
    document.documentElement.dataset.tjHydrated = "1";
    window.dispatchEvent(new Event("tilbudjagt:hydrated"));
  }, []);

  useEffect(() => {
    const stored = readConsent();
    setChoice(stored);
    if (stored) setOpen(false);
    if (stored) {
      setAnalytics(stored.analytics);
      setMarketing(stored.marketing);
    }
    const syncLang = () => setLang(readLang());
    syncLang();
    window.addEventListener("tilbudjagt:langchange", syncLang);
    window.addEventListener("storage", syncLang);
    window.addEventListener(OPEN_CONSENT_EVENT, openSettings);
    return () => {
      window.removeEventListener("tilbudjagt:langchange", syncLang);
      window.removeEventListener("storage", syncLang);
      window.removeEventListener(OPEN_CONSENT_EVENT, openSettings);
    };
  }, [openSettings]);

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

  // Closed: nothing fixed on the page edge. Re-opening goes through the
  // footer link «Cookieindstillinger» (OPEN_CONSENT_EVENT).
  if (tcfMode || !open) return null;

  return (
    <section
      ref={dialogRef}
      className="tj-consent"
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
    >
      {/* Round 23: the close button says «Luk» in words; × alone was unclear. */}
      <button ref={closeRef} type="button" className="tj-consent-close" aria-label="Luk cookiebanner uden at vælge" title="Luk cookiebanner" onClick={() => { setOpen(false); setExpanded(false); }}><span aria-hidden="true">×</span><span className="tj-consent-close-text">Luk</span></button>
      <h2 className="tj-consent-title">{t.title}</h2>
      <p className="tj-consent-body"><span className="tj-consent-body-long">{t.body}</span><span className="tj-consent-body-short">Vi bruger nødvendige cookies. Statistik og markedsføring bruges kun med dit samtykke.</span></p>
      {/* Round 21: the policy link sits outside the clamped paragraph, so it is
          never cut on phones. */}
      <p className="tj-consent-more">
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
          <label className="tj-consent-row">
            <span>
              <strong>{t.analytics}</strong>
              <p>{t.analyticsDesc}</p>
            </span>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(event) => setAnalytics(event.target.checked)}
            />
          </label>
          <label className="tj-consent-row">
            <span>
              <strong>{t.marketing}</strong>
              <p>{t.marketingDesc}</p>
            </span>
            <input
              type="checkbox"
              checked={marketing}
              onChange={(event) => setMarketing(event.target.checked)}
            />
          </label>
        </div>
      )}

      {/* Round 21: Accepter alle and Afvis alle stay visible in the expanded
          view next to «Gem valg»; a visitor never has to save a choice to
          get the equal accept/reject buttons back. */}
      <div className={`tj-consent-actions${expanded ? " tj-consent-actions-save" : ""}`}>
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
        {expanded ? (
          <button
            type="button"
            className="tj-consent-btn"
            onClick={() => decide(analytics, marketing)}
          >
            {t.save}
          </button>
        ) : (
          <button
            type="button"
            className="tj-consent-btn"
            onClick={() => setExpanded(true)}
          >
            {t.customize}
          </button>
        )}
      </div>
    </section>
  );
}
