"use client";

import { OPEN_CONSENT_EVENT } from "@/lib/consent";

export default function CookieSettingsLink({
  label = "Cookieindstillinger",
}: {
  label?: string;
}) {
  return (
    <button
      type="button"
      className="footer-cookie-btn"
      data-open-consent="1"
      onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}
    >
      {label}
    </button>
  );
}
