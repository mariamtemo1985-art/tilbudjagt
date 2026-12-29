"use client";

import { useEffect, useState, type FormEvent } from "react";
import SiteHeader from "@/components/site-header";
import { ArrowRight, Check, KeyRound, Store as StoreIcon } from "lucide-react";
import { STORES, STORE_CATEGORIES, type StoreCategory } from "@/lib/stores";
import { isIndexableStore } from "@/lib/indexable-stores";

const CATEGORY_KEYS = Object.keys(STORE_CATEGORIES) as StoreCategory[];

export default function AdminClient() {
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState<StoreCategory>("dagligvarer");
  const [status, setStatus] = useState<"partner" | "directory">("directory");
  const [website, setWebsite] = useState("");
  const [affiliateUrl, setAffiliateUrl] = useState("");
  const [network, setNetwork] = useState("");
  const [descriptionDa, setDescriptionDa] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [testMessage, setTestMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem("tj_admin_pw");
    if (saved) setPassword(saved);
  }, []);

  const slugify = (value: string) =>
    value
      .toLowerCase()
      .replace(/ø/g, "oe")
      .replace(/æ/g, "ae")
      .replace(/å/g, "aa")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("Gemmer…");
    sessionStorage.setItem("tj_admin_pw", password);
    try {
      const response = await fetch("/api/admin/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-password": password },
        body: JSON.stringify({
          store: {
            name,
            slug: slug || slugify(name),
            category,
            status,
            website,
            affiliateUrl,
            network,
            descriptionDa,
          },
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setMessage(response.status === 401 ? "Forkert adgangskode." : data.error || "Ikke gemt. Tjek felterne.");
      } else {
        setMessage("Gemt. Butikken vises på sitet om ca. et minut.");
        setName("");
        setSlug("");
        setWebsite("");
        setAffiliateUrl("");
        setDescriptionDa("");
      }
    } catch {
      setMessage("Ingen forbindelse til serveren. Prøv igen.");
    } finally {
      setBusy(false);
    }
  };

  // One newsletter test per press. No address is sent: the server always uses
  // NEWSLETTER_TEST_EMAIL.
  const sendTest = async () => {
    setTestBusy(true);
    setTestMessage("Sender…");
    try {
      const response = await fetch("/api/admin/newsletter-test", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-password": password },
        body: "{}",
      });
      const data = (await response.json().catch(() => ({}))) as { sent?: boolean; error?: string };
      if (response.ok && data.sent) setTestMessage("Testmailen er sendt til det indstillede testadresse alene.");
      else if (response.status === 401) setTestMessage("Forkert adgangskode.");
      else setTestMessage(data.error || "Mailen blev ikke sendt. Prøv igen senere.");
    } catch {
      setTestMessage("Ingen forbindelse til serveren.");
    } finally {
      setTestBusy(false);
    }
  };

  return (
    <main lang="da">
      <SiteHeader />

      <section className="wrap admin-section">
        <span className="eyebrow muted">ADMIN</span>
        <h1>Administration af butikker</h1>
        <p className="admin-intro">
          Data gemmes i sitets butiksfil, og Vercel genudsender sitet automatisk
          inden for ca. et minut. Skriv administratorens adgangskode én gang. Den
          bliver kun liggende i denne browser og gemmes ikke på serveren.
        </p>

        <form className="admin-card" onSubmit={submit}>
          <label className="admin-field">
            <span><KeyRound size={14} /> Adgangskode</span>
            <div className="admin-token-row">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Adgangskode"
                autoComplete="current-password"
                required
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? "Skjul" : "Vis"}
              </button>
            </div>
          </label>

          <div className="admin-grid">
            <label className="admin-field">
              <span>Butikkens navn</span>
              <input
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setSlug(slugify(event.target.value));
                }}
                placeholder="Fx Normal"
                required
              />
            </label>
            <label className="admin-field">
              <span>Link på sitet (slug)</span>
              <input
                value={slug}
                onChange={(event) => setSlug(slugify(event.target.value))}
                placeholder="normal"
                required
              />
            </label>
            <label className="admin-field">
              <span>Kategori</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value as StoreCategory)}
              >
                {CATEGORY_KEYS.map((key) => (
                  <option key={key} value={key}>{STORE_CATEGORIES[key].da}</option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Status</span>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as "partner" | "directory")}
              >
                <option value="directory">Direkte link (uden provision)</option>
                <option value="partner">Godkendt partner (affiliatelink)</option>
              </select>
            </label>
          </div>

          <label className="admin-field">
            <span>Butikkens website (https)</span>
            <input
              type="url"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              placeholder="https://www.normal.dk"
              required
            />
          </label>

          {status === "partner" && (
            <div className="admin-grid">
              <label className="admin-field">
                <span>Affiliatelink (https)</span>
                <input
                  type="url"
                  value={affiliateUrl}
                  onChange={(event) => setAffiliateUrl(event.target.value)}
                  placeholder="https://www.awin1.com/cread.php?…"
                  required
                />
              </label>
              <label className="admin-field">
                <span>Netværk</span>
                <input
                  value={network}
                  onChange={(event) => setNetwork(event.target.value)}
                  placeholder="Awin / Adtraction / Partner-ads"
                />
              </label>
            </div>
          )}

          <label className="admin-field">
            <span>Kort beskrivelse (dansk)</span>
            <textarea
              value={descriptionDa}
              onChange={(event) => setDescriptionDa(event.target.value)}
              rows={3}
              placeholder="Kort beskrivelse af butikken."
            />
          </label>

          <button className="admin-submit" type="submit" disabled={busy}>
            {busy ? "Gemmer…" : "Gem butik"} <ArrowRight size={16} />
          </button>
          {message && <p className="admin-message">{message}</p>}
        </form>

        <div className="admin-card admin-newsletter-test">
          <p className="admin-intro">
            Test af nyhedsbrev: ét tryk sender én testmail til det testadresse,
            der er sat i sitets indstillinger. Ingen adresse kan indtastes her,
            og der tilføjes ingen abonnent.
          </p>
          <button
            className="admin-submit"
            type="button"
            disabled={!password || testBusy}
            onClick={sendTest}
          >
            {testBusy ? "Sender…" : "Send testmail til nyhedsbrev"}
          </button>
          {testMessage && <p className="admin-message" role="status">{testMessage}</p>}
        </div>

        <h2 className="admin-list-title"><StoreIcon size={18} /> Nuværende butikker ({STORES.length})</h2>
        <ul className="admin-list">
          {STORES.map((store) => (
            <li key={store.slug}>
              <strong>{store.name}</strong>
              <small>{STORE_CATEGORIES[store.category].da}</small>
              <span className={store.status === "partner" ? "status-badge partner" : "status-badge directory"}>
                {store.status === "partner" ? <><Check size={11} /> Partner</> : "Direkte link"}
              </span>
              {isIndexableStore(store.slug) ? (
                <a href={`/butikker/${store.slug}`}>Vis</a>
              ) : (
                <a href={store.website} target="_blank" rel="noopener noreferrer">Website</a>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
