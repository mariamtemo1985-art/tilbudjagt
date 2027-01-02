"use client";

import { useState } from "react";
import { Bell, Menu, Search, Tag, X } from "lucide-react";
import ThemeToggle from "@/components/theme-toggle";

export const NAV_LINKS: { href: string; label: string }[] = [
  { href: "/rabatkoder", label: "Rabatkoder" },
  { href: "/ugens-tilbud", label: "Ugens tilbud" },
  // Round 23: the menu was missing a page the footer has («Alle tilbud»).
  { href: "/tilbud", label: "Alle tilbud" },
  { href: "/#prissammenligning", label: "Prissammenligning" },
  { href: "/butikker", label: "Se butikker" },
  { href: "/guides", label: "Guides" },
  { href: "/about.html", label: "Om os" },
  { href: "/contact.html", label: "Kontakt" },
];

/** One navigation for every page: same links, same menu button. */
export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="header wrap" data-site-header="1">
      <a className="brand" href="/">
        <span className="brand-mark"><Tag size={22} /></span>
        <span>Tilbud<span className="brand-accent">Jagt</span><small>.dk</small></span>
      </a>
      <nav className={`nav${menuOpen ? " nav-open" : ""}`} aria-label="Hovedmenu" data-site-nav="1">
        {NAV_LINKS.map((l) => (
          <a key={l.href} href={l.href} onClick={() => setMenuOpen(false)}>{l.label}</a>
        ))}
      </nav>
      <div className="header-actions">
        <ThemeToggle />
        <a className="search-btn" href="/#prissammenligning" aria-label="Søg og sammenlign priser">
          <Search size={17} aria-hidden="true" /><span className="search-btn-text">Søg</span>
        </a>
        <a className="vip-btn" href="/vip" aria-label="Tilbudsbrev">
          <Bell size={15} aria-hidden="true" /> <span className="vip-btn-text">Tilbudsbrev</span>
        </a>
        <button
          className="menu-btn"
          type="button"
          aria-label="Menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}<span>Menu</span>
        </button>
      </div>
    </header>
  );
}
