"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

/**
 * Round 23 (2 Jan 2027): one visible light/dark switch in the header.
 * The stored choice lives in localStorage «tilbudjagt_theme» and is applied
 * to <html data-tj-theme> before paint by the inline script in app/layout.tsx.
 * Without a stored choice the operating system decides.
 */
export const THEME_KEY = "tilbudjagt_theme";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);

  useEffect(() => {
    const stored = (() => {
      try { return window.localStorage.getItem(THEME_KEY); } catch { return null; }
    })();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const current = stored === "dark" || stored === "light" ? stored : mq.matches ? "dark" : "light";
    setTheme(current);
    const onChange = () => {
      if (!document.documentElement.getAttribute("data-tj-theme")) setTheme(mq.matches ? "dark" : "light");
    };
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const next: "light" | "dark" = theme === "dark" ? "light" : "dark";
  const label = theme === null ? "Skift tema" : next === "dark" ? "Skift til mørkt tema" : "Skift til lyst tema";
  const text = theme === "dark" ? "Lyst tema" : "Mørkt tema";

  return (
    <button
      type="button"
      id="tj-theme-toggle"
      className="theme-btn"
      data-tj-theme-toggle="1"
      aria-label={label}
      title={label}
      onClick={() => {
        document.documentElement.setAttribute("data-tj-theme", next);
        try { window.localStorage.setItem(THEME_KEY, next); } catch { /* private mode */ }
        setTheme(next);
      }}
    >
      {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
      <span className="theme-btn-text" aria-hidden="true">{text}</span>
    </button>
  );
}
