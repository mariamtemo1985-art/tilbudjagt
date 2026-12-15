import type { Metadata } from "next";
import Link from "next/link";
import { Bell, Check, ShieldCheck, Tag } from "lucide-react";
import SiteNav from "@/components/site-nav";
import VipWaitlistForm from "@/components/vip-waitlist-form";

export const metadata: Metadata = {
  title: "Gratis tilbudsbrev",
  description:
    "Tilmeld dig TilbudJagts gratis tilbudsbrev og få udvalgte tilbud, rabatkoder og guides fra danske butikker i din indbakke.",
  alternates: { canonical: "https://www.tilbudjagt.dk/vip" },
  openGraph: {
    title: "Gratis tilbudsbrev | TilbudJagt",
    description:
      "Gratis tilmelding uden konto eller betaling. Få udvalgte tilbud og guides i din indbakke.",
    url: "https://www.tilbudjagt.dk/vip",
    type: "website",
  },
};

const benefits = [
  {
    title: "Udvalgte tilbud",
    text: "Vi samler relevante tilbud fra danske butikker, så du ikke skal gennemgå hele butikslisten hver gang.",
  },
  {
    title: "Rabatkoder og guides",
    text: "Du får også nyttige rabatkoder og praktiske guides, når vi har noget, der er værd at dele.",
  },
  {
    title: "Kun det vigtige",
    text: "Vi sender ikke tilfældig markedsføring. Du får en mail, når der er relevante tilbud og guides, og du kan afmelde dig når som helst.",
  },
];

const faq = [
  {
    q: "Koster det noget at være med?",
    a: "Nej. Tilmeldingen er helt gratis og uden betaling. Du behøver ingen konto, modtager en velkomstmail og kan afmelde dig når som helst.",
  },
  {
    q: "Hvad får jeg i mailen?",
    a: "Du får udvalgte tilbud, rabatkoder og guides fra danske butikker. Vi sender ikke tilfældig markedsføring og sælger ikke din e-mailadresse.",
  },
  {
    q: "Hvor ofte sender I?",
    a: "Vi sender, når vi har samlet relevante tilbud og guides. Det kan variere med sæsonen, og du kan altid afmelde dig via linket i mailen.",
  },
  {
    q: "Kan jeg afmelde mig igen?",
    a: "Ja. Hver mail indeholder et afmeldingslink, og du kan også kontakte support på support@tilbudjagt.dk. Afmeldingen er gratis og øjeblikkelig.",
  },
  {
    q: "Er tilbudsbrevet et abonnement?",
    a: "Nej. Det er et gratis tilbudsbrev uden konto, betaling eller binding. Der er ingen skjulte gebyrer, og du kan afmelde dig når som helst.",
  },
  {
    q: "Hvilke butikker kommer med i mailen?",
    a: "Vi udvælger butikker og tilbud, som vi vurderer er relevante for danske forbrugere. Udvalget kan variere fra gang til gang, og vi lover ikke et bestemt antal butikker eller tilbud i hver mail.",
  },
];

export default function VipPage() {
  return (
    <main>
      <header className="header wrap">
        <Link className="brand" href="/">
          <span className="brand-mark">
            <Tag size={22} />
          </span>
          <span>
            Tilbud<span className="brand-accent">Jagt</span>
            <small>.dk</small>
          </span>
        </Link>
        <SiteNav ariaLabel="Hovedmenu">
          <Link href="/butikker">Butikker</Link>
          <Link href="/guides">Guides</Link>
          <Link href="/vip" aria-current="page">Tilbudsbrev</Link>
        </SiteNav>
        <div className="header-actions">
          <Link className="vip-btn" href="/vip" aria-current="page">
            <Bell size={15} /> Tilbudsbrev
          </Link>
        </div>
      </header>

      <section className="wrap" style={{ paddingTop: 48, paddingBottom: 34 }}>
        <span className="eyebrow" style={{ display: "inline-flex", gap: 7, alignItems: "center" }}>
          <Bell size={15} /> GRATIS TILBUDSBREV
        </span>
        <h1 style={{ fontSize: "clamp(30px, 5vw, 48px)", lineHeight: 1.08, margin: "12px 0" }}>
          Få udvalgte tilbud og guides direkte i din indbakke.
        </h1>
        <p className="lead" style={{ maxWidth: 760, fontSize: 18, lineHeight: 1.65 }}>
          Tilbudsbrevet er TilbudJagts gratis nyhedsbrev. Vi samler relevante tilbud, rabatkoder og
          guides fra danske butikker og sender dem til dig, når der er noget, der er værd at
          dele. Der kræves ingen konto, og du kan afmelde dig når som helst.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 18 }}>
          <a className="partner-cta" href="#tilmeld">Tilmeld gratis</a>
          <Link className="text-link" href="/guides">Læs vores guides</Link>
        </div>
      </section>

      <section className="wrap" style={{ paddingBottom: 34 }} aria-label="Fordele ved tilbudsbrevet">
        <div className="feature-row">
          {benefits.map((benefit) => (
            <div className="feature-card" key={benefit.title}>
              <Check />
              <div>
                <h3>{benefit.title}</h3>
                <p>{benefit.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="wrap" style={{ paddingBottom: 34 }}>
        <h2 style={{ fontSize: 26, marginBottom: 12 }}>Sådan bruger du tilbudsbrevet</h2>
        <p style={{ lineHeight: 1.7, color: "var(--muted)", maxWidth: 820 }}>
          Når du modtager en mail, så start med at se på datoen og de butikker, der er nævnt.
          Et tilbud kan være tidsbegrænset, og prisen kan ændre sig, før du når at købe. Klik
          videre til butikkens egen side, og tjek den endelige pris, levering og returvilkår,
          før du beslutter dig.
        </p>
        <p style={{ lineHeight: 1.7, color: "var(--muted)", maxWidth: 820 }}>
          Du behøver ikke åbne hver mail eller købe noget for at være med. Brug tilbudsbrevet
          som inspiration, når du alligevel skal handle, og spring de tilbud over, der ikke
          passer til dit behov. Hvis du vil have færre mails, kan du afmelde dig og tilmelde
          dig igen senere.
        </p>
      </section>

      <section className="wrap" style={{ paddingBottom: 34 }}>
        <h2 style={{ fontSize: 26, marginBottom: 12 }}>Hvad tilbudsbrevet ikke er</h2>
        <p style={{ lineHeight: 1.7, color: "var(--muted)", maxWidth: 820 }}>
          Tilbudsbrevet er ikke en betalt rabatklub, og du får ikke adgang til hemmelige priser, fordi
          du er på listen. Vi sælger heller ikke din e-mailadresse til tredjeparter og sender
          ikke tilfældige reklamer for produkter, vi ikke selv har valgt.
        </p>
        <p style={{ lineHeight: 1.7, color: "var(--muted)", maxWidth: 820 }}>
          Vi kan ikke garantere, at hver mail indeholder et tilbud, der passer til dig. Du kan
          altid svare på en mail eller skrive til support, hvis du vil have hjælp til at
          afmelde dig eller forstå, hvordan vi udvælger indhold.
        </p>
      </section>

      <section
        id="tilmeld"
        className="wrap"
        style={{
          display: "grid",
          gap: 28,
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          alignItems: "start",
          paddingTop: 18,
          paddingBottom: 46,
        }}
      >
        <div>
          <h2 style={{ fontSize: 28, marginBottom: 10 }}>Tilmeld tilbudsbrevet</h2>
          <p style={{ lineHeight: 1.7, color: "var(--muted)" }}>
            Udfyld din e-mailadresse, og giv samtykke til, at vi må sende dig TilbudJagts gratis tilbudsbrev. Du behøver ikke oprette en konto.
            Du får en velkomstmail og derefter udvalgte tilbud og guides. Vi sælger ikke din
            e-mailadresse og sender ikke tilfældig markedsføring.
          </p>
          <p style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, color: "var(--muted)" }}>
            <ShieldCheck size={16} /> Gratis · uden betaling · afmeld når som helst
          </p>
        </div>
        <div
          style={{
            background: "var(--paper)",
            border: "1px solid var(--line)",
            borderRadius: 16,
            padding: 24,
          }}
        >
          <VipWaitlistForm />
          <p style={{ fontSize: 12, color: "var(--muted)", margin: "12px 0 0", lineHeight: 1.6 }}>
            Læs mere i vores <Link href="/privacy.html">privatlivspolitik</Link>. Du kan altid
            trække dit samtykke tilbage via afmeldingslinket i vores mails eller ved at
            kontakte <a href="mailto:support@tilbudjagt.dk">support@tilbudjagt.dk</a>.
          </p>
        </div>
      </section>

      <section className="wrap" style={{ paddingBottom: 50 }}>
        <h2 style={{ fontSize: 26, marginBottom: 16 }}>Ofte stillede spørgsmål</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {faq.map((item) => (
            <details
              key={item.q}
              style={{
                background: "var(--white)",
                border: "1px solid var(--line)",
                borderRadius: 12,
                padding: "14px 16px",
              }}
            >
              <summary style={{ cursor: "pointer", fontWeight: 800 }}>{item.q}</summary>
              <p style={{ margin: "10px 0 0", lineHeight: 1.7 }}>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="footer">
        <div className="wrap footer-inner">
          <Link className="brand footer-brand" href="/">
            <span className="brand-mark">
              <Tag size={20} />
            </span>
            <span>
              Tilbud<span className="brand-accent">Jagt</span>
              <small>.dk</small>
            </span>
          </Link>
          <p>Gratis tilbudsbrev. Ingen betaling og ingen skjulte vilkår.</p>
          <nav aria-label="Footer">
            <Link href="/about.html">Om os</Link> · <Link href="/contact.html">Kontakt</Link> ·{" "}
            <Link href="/privacy.html">Privatliv</Link> · <Link href="/vilkaar.html">Vilkår</Link>
          </nav>
          <span>© {new Date().getFullYear()} TilbudJagt.dk</span>
        <span>Ansvarlig redaktør: Mariam</span>
        </div>
      </footer>
    </main>
  );
}
