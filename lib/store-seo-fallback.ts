import type { Store } from "@/lib/stores";
import { getStoreCategoryLabel } from "@/lib/stores";
import { getStoreCommission } from "@/lib/store-commissions";
import type { StoreSeoContent } from "@/lib/store-seo-content";

type CategoryGuide = {
  intro: string;
  bullets: string[];
  tips: string;
  faq: string;
};

const GUIDES: Record<Store["category"], CategoryGuide> = {
  hjem: {
    intro:
      "I kategorien hjem og bolig finder du typisk møbler, opbevaring, belysning, tekstiler, køkkenudstyr og mindre ting til indretning. Udvalget varierer fra butik til butik, så tjek mål, materialer og leveringsvilkår, før du køber.",
    bullets: [
      "Møbler, reoler og opbevaring",
      "Belysning og tekstiler",
      "Køkken- og spiseudstyr",
      "Dekoration og sæsonvarer",
    ],
    tips:
      "Mål området, før du vælger en møbel- eller opbevaringsløsning. Sammenlign materialer, samlet pris med levering og butikkens returmuligheder. Hvis varen skal samles, så læs monteringsvejledningen og kontroller, om værktøj følger med.",
    faq:
      "Start med at måle op, sammenlign materialer og samlet pris med levering, og tjek butikkens retur- og monteringsvilkår.",
  },
  dagligvarer: {
    intro:
      "Dagligvarer dækker fødevarer, drikkevarer, husholdningsartikler og ofte også nonfood. Tilbud skifter hurtigt, og udvalget kan variere mellem butikker og uger.",
    bullets: [
      "Frugt, grønt og mejeri",
      "Kød, fisk og pålæg",
      "Brød, pasta og konserves",
      "Rengøring og husholdning",
    ],
    tips:
      "Sammenlign enhedspris, holdbarhed og mængde. En stor pakke er ikke altid billigere pr. kilo eller liter. Planlæg måltider, før du køber ind, så du undgår madspild.",
    faq:
      "Sammenlign enhedsprisen, tjek holdbarheden, og planlæg dine måltider før indkøbet. En stor rabat er kun god, hvis du faktisk får brugt varen.",
  },
  elektronik: {
    intro:
      "Elektronik omfatter computere, telefoner, TV, lyd, hvidevarer og tilbehør. Modelnummer, garanti og samlet pris betyder mere end et stort procenttal.",
    bullets: [
      "Computere, tablets og tilbehør",
      "Mobiltelefoner og wearables",
      "TV, lyd og gaming",
      "Hvidevarer og smart home",
    ],
    tips:
      "Find det præcise modelnummer, sammenlign samlet pris med fragt og eventuel montering, og tjek garanti, retur og energiforbrug. Ældre modeller kan være billige, men de mangler måske nyere funktioner og opdateringer.",
    faq:
      "Find det præcise modelnummer, sammenlign den samlede pris med fragt og montering, og kontroller garanti, retur og energiforbrug, før du køber.",
  },
  sport: {
    intro:
      "Sport og fritid dækker træning, outdoor, cykling, løb og udstyr til fritidsaktiviteter. Pasform, materiale og holdbarhed er afgørende for, om et tilbud er pengene værd.",
    bullets: [
      "Træning og fitness",
      "Løb og cykling",
      "Outdoor og vandring",
      "Sportstøj og fodtøj",
    ],
    tips:
      "Prøv udstyr efter den aktivitet, du faktisk dyrker, og kontroller pasform, vægt og materiale. Sammenlign garantien og reservedele, hvis produktet skal bruges over lang tid.",
    faq:
      "Vælg efter den aktivitet og pasform, du faktisk bruger, og sammenlign materiale, holdbarhed, garanti og reservedele — ikke kun rabatten.",
  },
  mode: {
    intro:
      "Mode dækker tøj, sko og accessories. Størrelse, materiale, pasform og returvilkår betyder mere end den viste rabat.",
    bullets: [
      "Tøj til hverdag og fest",
      "Sko og støvler",
      "Tasker og accessories",
      "Sæson- og outletvarer",
    ],
    tips:
      "Tjek størrelsestabeller, materiale og vaskepleje, før du køber. Sammenlign den samlede pris med fragt og retur, og vær opmærksom på, om varen er en outlet- eller restparti.",
    faq:
      "Tjek størrelsestabellen, materialet og vaskeplejen, og sammenlign den samlede pris med fragt og retur, før du bestiller.",
  },
  skoenhed: {
    intro:
      "Skønhed dækker makeup, hudpleje, parfume og velvære. Ingredienser, hudtype og holdbarhed er vigtige for at vurdere et tilbud.",
    bullets: [
      "Makeup og farve",
      "Hudpleje og rens",
      "Hårpleje og styling",
      "Parfume og kropspleje",
    ],
    tips:
      "Tjek ingredienslisten, om produktet passer til din hudtype, og om åbningen betyder, at det skal bruges inden for en bestemt periode. Sammenlign pris pr. ml eller stk.",
    faq:
      "Sammenlign ingredienser, mængde og pris pr. ml, og tjek holdbarheden efter åbning. Vælg et produkt, der passer til din hudtype og dit behov.",
  },
  stormagasin: {
    intro:
      "Et stormagasin har et bredt sortiment på tværs af bolig, elektronik, mode, sport og fritid. Det gør det muligt at samle flere indkøb, men også let at købe mere end nødvendigt.",
    bullets: [
      "Bolig og husholdning",
      "Elektronik og tilbehør",
      "Mode og skønhed",
      "Sport, fritid og sæsonvarer",
    ],
    tips:
      "Skriv en liste over det, du faktisk mangler, og sammenlign den samlede pris inklusive fragt. Et bredt sortiment kan friste til merindkøb, så hold listen åben, mens du sammenligner.",
    faq:
      "Lav en liste, sammenlign den samlede pris inklusive fragt, og tjek levering og retur. Et bredt sortiment gør det ekstra vigtigt at holde sig til det, du mangler.",
  },
  pleje: {
    intro:
      "Personlig pleje omfatter hudpleje, hårpleje, tandpleje, bad og kropspleje. Ingredienser, hudtype og størrelse betyder mere end en stor rabat.",
    bullets: [
      "Hudpleje og rens",
      "Hårpleje og styling",
      "Tandpleje og mundhygiejne",
      "Bad og kropspleje",
    ],
    tips:
      "Læs ingredienslisten, og tjek om produktet passer til din hudtype eller dit behov. Sammenlign pris pr. ml eller stk., og vær opmærksom på holdbarhed efter åbning.",
    faq:
      "Læs ingredienslisten, sammenlign pris pr. ml eller stk., og tjek holdbarheden efter åbning. Vælg det produkt, der passer til din hudtype.",
  },
};

function formatCheckedAt(value?: string): string {
  if (!value) return "ikke oplyst";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "ikke oplyst";
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${day}.${month}.${date.getUTCFullYear()}`;
}

export function getFallbackStoreSeoContent(store: Store): StoreSeoContent {
  const guide = GUIDES[store.category];
  const category = getStoreCategoryLabel(store, "da");
  const partner = store.status === "partner" && Boolean(store.affiliateUrl);
  const commission = getStoreCommission(store.slug);
  const checked = formatCheckedAt(store.checkedAt);
  const commissionText = partner
    ? commission > 0
      ? `Den registrerede provisionssats er ${commission}% af købet.`
      : "Provisionssatsen er ikke verificeret i vores system."
    : "Der er ingen provision på dette link.";

  return {
    title: `${store.name} – butiksinfo, ${category.toLowerCase()} og partnerstatus | TilbudJagt.dk`,
    description: `${store.description.da} Se partnerstatus, købsråd og ofte stillede spørgsmål om ${store.name}.`,
    h1: `${store.name} – butiksinfo og købsråd`,
    intro: `${store.description.da} På denne side finder du praktisk butiksinfo, købsråd og svar på almindelige spørgsmål, så du kan vurdere et tilbud fra ${store.name} på et bedre grundlag.`,
    sections: [
      {
        heading: "Butikken kort fortalt",
        body: `${store.description.da} ${store.name} er kategoriseret under ${category.toLowerCase()} på TilbudJagt.dk. Vi har sidst kontrolleret butikkens oplysninger ${checked}.`,
      },
      {
        heading: `Hvad finder du hos ${store.name}?`,
        body: guide.intro,
        bullets: guide.bullets,
      },
      {
        heading: `Sådan vurderer du et tilbud fra ${store.name}`,
        body: guide.tips,
      },
      {
        heading: "Partnerstatus og gennemsigtighed",
        body: partner
          ? `TilbudJagt har en godkendt partneraftale med ${store.name}. Når du bruger vores link, kan vi modtage en provision, hvis du gennemfører et køb. Din pris ændres ikke. ${commissionText}`
          : `TilbudJagt har endnu ikke en godkendt partneraftale med ${store.name}. Linket går direkte til butikkens eget website, og vi modtager ingen provision. ${commissionText}`,
      },
    ],
    faq: [
      {
        question: `Er ${store.name} en godkendt partner på TilbudJagt?`,
        answer: partner
          ? `Ja. ${store.name} er registreret som godkendt partner, og linket er markeret som et kommercielt partnerlink.`
          : `Nej. ${store.name} er registreret som et direkte link uden en godkendt partneraftale.`,
      },
      {
        question: `Får TilbudJagt provision, når jeg handler hos ${store.name}?`,
        answer: partner
          ? `Ja, hvis du klikker på vores partnerlink og gennemfører et køb. ${commissionText} Din pris ændres ikke.`
          : `Nej. Der er ingen partneraftale på dette link, så TilbudJagt modtager ingen provision.`,
      },
      {
        question: `Hvorfor viser TilbudJagt ikke aktuelle priser fra ${store.name}?`,
        answer:
          "Vi viser først priser og tilbud, når de kommer fra butikkens egne data eller et godkendt partnerfeed. Ellers henviser vi til butikken, så du altid ser den aktuelle pris og de gældende vilkår.",
      },
      {
        question: `Hvordan finder jeg det bedste tilbud hos ${store.name}?`,
        answer: guide.faq,
      },
    ],
    related: [
      { label: "Alle butikker", href: "/butikker" },
      { label: "Aktuelle tilbud", href: "/tilbud" },
      { label: "Guides og købsråd", href: "/guides" },
      { label: "Ugens tilbud", href: "/ugens-tilbud" },
    ],
  };
}
