"use client";

import { useState } from "react";

const LABELS = {
  da: { copy: "Kopier", copied: "Kopieret", aria: (code: string) => `Kopier rabatkode ${code}` },
    } as const;

export default function CopyCode({ code, lang = "da" }: { code: string; lang?: "da" }) {
  const [copied, setCopied] = useState(false);
  const labels = LABELS[lang];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      className={`code-copy${copied ? " is-copied" : ""}`}
      onClick={copy}
    >
      <code>{code}</code>
      <span>{copied ? labels.copied : labels.copy}</span>
    </button>
  );
}
