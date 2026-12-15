import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BookOpen, Check, Tag } from "lucide-react";
import SiteNav from "@/components/site-nav";

export const metadata: Metadata = {
  title: { absolute: "Redaktionen | TilbudJagt.dk" },
  description:
    "Sådan arbejder TilbudJagt med tilbud, priser, butiksinfo og affiliate-links. Læs vores redaktionelle principper og hvordan vi vurderer et tilbud.",
  alternates: { canonical: "https://www.tilbudjagt.dk/redaktion" },
};

const principles = [
  "Vi viser ikke en pris, hvis vi ikke kan henvise til butikkens egen side.",
  "Vi kalder ikke et tilbud godt, før førpris, enhedspris og vilkår er sammenlignet.",
  "Vi mærker affiliate-links tydeligt, så du kan se, hvornår vi kan modtage provision.",
  "Vi retter fejl, når vi bliver opmærksomme på dem, og vi skriver datoen på indholdet.",
];

export default function RedaktionPage() {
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
          <Link href="/guides">Guides</Link>
          <Link href="/butikker">Butikker</Link>
          <Link href="/about.html">Om os</Link>
          <Link href="/contact.html">Kontakt</Link>
        </SiteNav>
        <div className="header-actions">
          <Link className="vip-btn" href="/vip">Tilbudsbrev</Link>
        </div>
      </header>

      <article className="wrap guide-article">
        <Link className="text-link" href="/">
          <ArrowLeft size={15} /> Tilbage til forsiden
        </Link>
        <span className="eyebrow muted">
          <BookOpen size={14} /> OM TILBUDJAGT
        </span>
        <h1>Redaktionen på TilbudJagt</h1>
        <p className="guide-article-lead">
          TilbudJagt er en dansk guide til tilbud, priser og smartere indkøb. Vi forklarer,
          hvordan du vurderer et tilbud, før du køber, og vi gør det tydeligt, når et link kan
          give os provision.
        </p>
        <p className="guide-updated">
          Af Mariam Sabri Temo, redaktør · Sidst opdateret 14. december 2026
        </p>

        <section>
          <h2>Hvad vi laver</h2>
          <p>
            TilbudJagt samler butikker, produkter og tilbud i et overblik, som er beregnet til
            almindelige danske forbrugere. Målet er ikke at vise flest mulige links, men at gøre
            det lettere at se, om et tilbud faktisk er relevant, og hvad man bør undersøge, før
            man køber.
          </p>
          <p>
            Indholdet består af butikssider, kategorisider og redaktionelle guides. Butikssiderne
            beskriver sortiment, linktype og de vilkår, du bør kontrollere hos butikken.
            Guiderne går mere i dybden med pris, levering, retur, garanti og almindelige
            faldgruber ved tilbud og rabatkoder.
          </p>
        </section>

        <section>
          <h2>Sådan udvælger vi butikker</h2>
          <p>
            Vi skelner mellem godkendte partnerbutikker og butikker, som vi linker til uden en
            partneraftale. En partnerbutik har et aftalt link og kan give TilbudJagt provision,
            hvis du handler. En butik uden aftale vises som et direkte link uden sporingskode.
          </p>
          <p>
            En butik kommer ikke øverst, fordi den betaler mere. Rækkefølgen kan tage udgangspunkt
            i kategori, relevans og den dokumentation, vi har om butikken. Hvis en butik ikke har
            et fungerende link eller en opdateret beskrivelse, viser vi den ikke som et aktuelt
            tilbud.
          </p>
        </section>

        <section>
          <h2>Sådan vurderer vi et tilbud</h2>
          <p>
            Et nedsat prisskilt er ikke i sig selv et godt tilbud. Vi ser på fire ting, før et
            tilbud får plads i en guide eller en fremhævet sektion:
          </p>
          <ul>
            <li>
              <strong>Førprisen:</strong> Er prisen faktisk gældende, eller er den blot sat op
              kort før kampagnen?
            </li>
            <li>
              <strong>Enhedsprisen:</strong> Er prisen pr. kilo, liter eller styk bedre end en
              mindre eller større pakke?
            </li>
            <li>
              <strong>Levering og lager:</strong> Koster fragten ekstra, og kan du få varen inden
              for den periode, du skal bruge den?
            </li>
            <li>
              <strong>Retur og garanti:</strong> Hvordan fungerer fortrydelsesret, returnering og
              reklamation hos den konkrete butik?
            </li>
          </ul>
          <p>
            Vi kan ikke garantere, at en pris stadig er gældende, når du åbner butikken. Priser,
            lager og kampagner ændrer sig. Derfor skal den endelige pris og de endelige vilkår
            altid bekræftes på butikkens egen side, før du betaler.
          </p>
        </section>

        <section>
          <h2>Sådan bruger vi affiliate-links</h2>
          <p>
            Nogle links på TilbudJagt er affiliate-links. Det betyder, at butikken kan registrere,
            at du kom fra os, hvis du klikker videre og handler. Butikken betaler en provision til
            TilbudJagt. Provisionen lægges ikke oveni din pris.
          </p>
          <p>
            Vi mærker kommercielle links som «Reklamelink» eller forklarer det i teksten. Links
            uden provision er mærket som «Direkte link». Du kan altid vælge at gå direkte til
            butikkens hjemmeside, hvis du hellere vil det.
          </p>
        </section>

        <section>
          <h2>Hvad vi ikke gør</h2>
          <p>
            Vi opfinder ikke priser, rabatkoder eller butiksaftaler. Vi skriver ikke falske
            anmeldelser, og vi skjuler ikke, når et link kan give os en indtægt. Vi kopierer ikke
            andre websiteers tekster og udgiver dem som vores egne.
          </p>
          <p>
            Hvis vi ikke har en godkendt aftale med en butik, siger vi det. Hvis vi ikke kan
            bekræfte en oplysning, formulerer vi os derefter i stedet for at fylde siden med
            gæt.
          </p>
        </section>

        <section>
          <h2>Sådan opdaterer vi indholdet</h2>
          <p>
            Guider og butikssider får en dato, når de opdateres. Når en butik skifter link,
            sortiment eller vilkår, retter vi siden, hvis vi har oplysningerne. Nogle priser og
            kampagner skifter hurtigere, end vi kan følge med. Derfor er datoen på siden et
            udgangspunkt, ikke en garanti for, at alt stadig er identisk.
          </p>
          <p>
            Finder du en fejl, en udløbet pris eller et link, der ikke virker, kan du skrive til
            <a href="mailto:support@tilbudjagt.dk"> support@tilbudjagt.dk</a>. Skriv gerne sidens
            adresse og en kort beskrivelse, så vi kan rette det.
          </p>
        </section>

        <section>
          <h2>Hvem står bag</h2>
          <p>
            TilbudJagt drives af Mariam Sabri Temo i Danmark. Siden er bygget som et uafhængigt
            dansk tilbuds- og guideprojekt. Du kan læse mere om siden på
            <Link href="/about.html"> Om os</Link> og se, hvordan vi behandler personoplysninger i
            <Link href="/privacy.html"> privatlivspolitikken</Link>.
          </p>
        </section>

        <section>
          <h2>Vores principper i kort form</h2>
          <ul>
            {principles.map((principle) => (
              <li key={principle} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                <Check size={17} style={{ flexShrink: 0, marginTop: 4 }} />
                <span>{principle}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Læs videre</h2>
          <p>
            <Link className="text-link" href="/guides">Se alle guides</Link>
            {" · "}
            <Link className="text-link" href="/butikker">Se alle butikker</Link>
            {" · "}
            <Link className="text-link" href="/contact.html">Kontakt redaktionen</Link>
          </p>
        </section>
      </article>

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
          <p>Redaktionelle principper, tydelige links og ingen opdigtede priser.</p>
          <nav aria-label="Footer">
            <Link href="/about.html">Om os</Link> · <Link href="/contact.html">Kontakt</Link> ·{" "}
            <Link href="/privacy.html">Privatliv</Link> · <Link href="/vilkaar.html">Vilkår</Link>
          </nav>
          <span>© {new Date().getFullYear()} TilbudJagt.dk</span>
        <span>Ansvarlig redaktør: Mariam Sabri Temo</span>
        </div>
      </footer>
    </main>
  );
}
