"use client";

import { FormEvent, useRef, useState } from "react";

const COPY = {
  email: "Din e-mailadresse",
  consent:
    "Jeg accepterer at modtage TilbudJagts gratis tilbudsbrev med udvalgte tilbud, rabatkoder og guides. Tilmeldingen kræver ingen konto. Afmeld via linket i hver mail.",
  submit: "Tilmeld",
  sending: "Sender…",
  success: "Din e-mail er gemt til tilbudsbrevet.",
  already: "Du er allerede tilmeldt TilbudJagts tilbudsbrev.",
  error: "Tilmeldingen kunne ikke gennemføres. Prøv igen om et øjeblik.",
};

export default function VipWaitlistForm() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setStatus(COPY.sending);

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent }),
      });
      const data = await response.json().catch(() => null);
      setStatus(
        response.ok
          ? data?.alreadySubscribed
            ? COPY.already
            : COPY.success
          : data?.subscriptionSaved ? "Tilmeldingen er gemt, men velkomstmailen kunne ikke sendes." : COPY.error,
      );
      if (response.ok) setEmail("");
    } catch {
      setStatus(COPY.error);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} style={{ display: "grid", gap: 12, maxWidth: 560 }}>
      <label style={{ display: "grid", gap: 6, fontWeight: 700 }}>
        E-mail
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={COPY.email}
          disabled={submitting}
          style={{
            border: "1px solid #9fb0a4",
            borderRadius: 10,
            padding: "13px 14px",
            font: "inherit",
            background: "var(--white)",
            color: "var(--ink)",
          }}
        />
      </label>
      <label style={{ display: "flex", gap: 9, alignItems: "flex-start", fontSize: 13, lineHeight: 1.5 }}>
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          required
          disabled={submitting}
          style={{ marginTop: 3 }}
        />
        <span>{COPY.consent}</span>
      </label>
      <button
        type="submit"
        disabled={submitting}
        style={{
          border: 0,
          borderRadius: 10,
          padding: "13px 18px",
          background: "#0b6b3a",
          color: "#fff",
          font: "inherit",
          fontWeight: 800,
          cursor: "pointer",
        }}
      >
        {submitting ? COPY.sending : COPY.submit}
      </button>
      <p role="status" aria-live="polite" style={{ margin: 0, minHeight: 22, fontSize: 13 }}>
        {status}
      </p>
    </form>
  );
}
