import storePages from "@/content/store-pages.json";

export type StoreSeoContent = {
  title: string;
  description: string;
  h1?: string;
  intro: string;
  sections: { heading: string; body: string; bullets?: string[] }[];
  faq: { question: string; answer: string }[];
  related: { label: string; href: string }[];
  /** Facts read on the store's own page, with the date they were read. */
  sources?: { label: string; url: string; visited: string }[];
  /** Shipping/return summary shown in the table; must repeat the page text. */
  shipping?: { text: string; set: string };
};

export const MIN_STORE_SEO_WORDS = 200;
export const MIN_STORE_SEO_SECTIONS = 3;
export const MIN_STORE_SEO_FAQ = 3;

/**
 * Runtime guard used by metadata and sitemap generation.
 * A store page is only indexable when it has enough original content,
 * even if its slug is accidentally added to the indexable list.
 */
export function hasSubstantialStoreSeo(
  content: StoreSeoContent | undefined,
): boolean {
  if (!content) return false;
  const parts: string[] = [
    content.title,
    content.description,
    content.h1 ?? "",
    content.intro,
  ];
  for (const section of content.sections) {
    parts.push(section.heading, section.body, ...(section.bullets ?? []));
  }
  for (const item of content.faq) {
    parts.push(item.question, item.answer);
  }
  const words = parts.join(" ").split(/\s+/).filter(Boolean).length;
  return (
    words >= MIN_STORE_SEO_WORDS &&
    content.sections.length >= MIN_STORE_SEO_SECTIONS &&
    content.faq.length >= MIN_STORE_SEO_FAQ
  );
}

const CONTENT: Record<string, StoreSeoContent> = {
  goldi: {
    title: "Goldi smykker, materialer og tilbud | TilbudJagt.dk",
    description:
      "Læs om Goldi, dansk smykkewebshop med ædelmetal, og se hvordan du vurderer materiale, størrelse og returvilkår, før du køber.",
    h1: "Goldi – smykker, materialer og tilbud",
    intro:
      "Goldi er en dansk smykkewebshop med ægte smykker af ædelmetal til outletpriser. Sortimentet omfatter blandt andet ørestikker og ørehængere i forskellige materialer og designs. På denne side samler vi praktisk butiksinfo og en enkel metode til at vurdere et smykkekøb, før du fortsætter til Goldis egen webshop. Vi viser kun konkrete varer og priser, når de kommer fra vores partnerfeed, og du kan altid se den aktuelle pris og lagerstatus hos Goldi.",
    sections: [
      {
        heading: "Hvad finder du hos Goldi?",
        body:
          "Goldi beskriver sit sortiment som ægte smykker af ædelmetal til outletpriser. I vores feed ses eksempler som ørestikker med zirconia og forskellige ørehængere, men udvalget kan ændre sig fra uge til uge. Fordi det er en webshop, foregår hele købet på Goldis egen side. Brug vores side til at få overblik over butikken og de varer, der er registreret i feedet, og tjek derefter størrelse, materiale og lager direkte hos Goldi.",
        bullets: [
          "Forsiden fremhæver gratis fragt, fri returret og 2 års garanti (set 19. december 2026).",
          "Smykker af ædelmetal ifølge butikkens egen beskrivelse",
          "Ørestikker, ørehængere og skiftende smykkedesigns",
          "Outletpriser og kampagner kan variere over tid",
          "Køb, betaling og levering foregår på goldi.dk",
        ],
      },
      {
        heading: "Sådan vurderer du et smykkekøb",
        body:
          "Ved smykker er materialet mindst lige så vigtigt som prisen. Læs varebeskrivelsen, og se om der står hvilket ædelmetal smykket er lavet af, om det er belagt, og hvordan det skal plejes. Kontroller også mål og vægt, så ørestikker eller en halskæde passer til det, du ønsker. Hvis du køber en gave, så gem en skærmbillede af varebeskrivelsen og ordrebekræftelsen, så du kan sammenligne, hvis der opstår spørgsmål senere.",
        bullets: [
          "Læs materiale- og plejeoplysningerne på varens egen side",
          "Sammenlign mål, vægt og størrelse – ikke kun rabatprocenten",
          "Tjek butikkens retur- og byttevilkår, før du bestiller",
          "Gem ordrebekræftelse og varebeskrivelse som dokumentation",
        ],
      },
      {
        heading: "Sådan fungerer partnerlinket",
        body:
          "TilbudJagt har en godkendt partneraftale med Goldi via Partner-ads. Når du klikker på et Goldi-link på vores side, kan vi modtage en provision, hvis du gennemfører et køb. Provisionen ændrer ikke den pris, du betaler hos Goldi. Vi viser tydeligt, at linket er et reklamelink, og vi viser ikke priser, som vi ikke kan dokumentere fra feedet. Hvis du vil undgå partnerlinket, kan du gå direkte til goldi.dk – men så hjælper du ikke TilbudJagt med at finansiere guides og drift.",
      },
      {
        heading: "Priser, lager og ændringer",
        body:
          "Priserne i vores feed er et øjebliksbillede og kan ændre sig, hvis Goldi justerer kampagner, størrelser eller lager. Derfor skriver vi altid, at du skal kontrollere den endelige pris i kurven, før du betaler. Hvis en vare er udsolgt, kan den stadig være synlig i vores oversigt, indtil feedet opdateres. Meld gerne en fejl til support@tilbudjagt.dk med sidens adresse og et skærmbillede, så retter vi det hurtigst muligt.",
      },
    ],
    faq: [
      {
        question: "Er Goldi en godkendt partner på TilbudJagt?",
        answer:
          "Ja. Goldi er en godkendt partner via Partner-ads. Det betyder, at TilbudJagt kan modtage en provision, hvis du køber via et af vores links. Din pris hos Goldi ændres ikke.",
      },
      {
        question: "Hvilke smykker sælger Goldi?",
        answer:
          "Goldi beskriver sit sortiment som ægte smykker af ædelmetal til outletpriser. I vores feed findes blandt andet ørestikker og ørehængere, men det konkrete udvalg kan ændre sig. Se altid Goldis egen vareside for materiale, mål og lager.",
      },
      {
        question: "Kan jeg returnere et smykke købt hos Goldi?",
        answer:
          "Retur- og byttevilkårene fastsættes af Goldi. Læs dem på goldi.dk, før du bestiller, og gem din ordrebekræftelse. TilbudJagt er ikke sælger og kan ikke behandle returneringer.",
      },
      {
        question: "Er priserne på TilbudJagt altid opdaterede?",
        answer:
          "Nej, priser og lager kan ændre sig mellem vores feedopdateringer. Brug priserne som et overblik, og kontroller altid den endelige pris og lagerstatus i Goldis kurv, før du betaler.",
      },
    ],
    shipping: {
      text: "Forsiden fremhæver gratis fragt, fri returret og 2 års garanti.",
      set: "2026-12-19",
    },
    sources: [
      { label: "goldi.dk – forside", url: "https://goldi.dk/", visited: "2026-12-19" },
    ],
    related: [
      { label: "Global Urban Jewelry", href: "/butikker/global-urban-jewelry" },
      { label: "Boozt", href: "/butikker/boozt" },
      { label: "Matas", href: "/butikker/matas" },
    ],
  },
  power: {
    title: "POWER åbningstider, butikker og tilbud | TilbudJagt.dk",
    description:
      "Se POWER-butikker, åbningstider og aktuelle tilbud. Find adresser i Horsens og Aalborg, og tjek priser direkte hos POWER.",
    h1: "POWER – åbningstider, butikker og tilbud",
    intro:
      "POWER er en dansk elektronikkæde med både fysiske butikker og webshop. Sortimentet spænder fra TV og hvidevarer til computere, mobiltelefoner og forbrugerelektronik. På denne side finder du adresser og åbningstider for POWER i Horsens og Aalborg, praktisk butiksinfo og links til aktuelle tilbud.",
    sections: [
      {
        heading: "POWER åbningstider og butikker",
        body:
          "POWER har butikker i hele Danmark. Den enkelte butik kan have særlige åbningstider på helligdage, i ferier og på kampagnedage, så tjek altid den konkrete butik på POWERs officielle butiksfinder, før du tager af sted. På de undersøgte butikssider i november 2026 var de typiske tider mandag–torsdag 10–20, fredag 10–18 og lørdag–søndag 10–20. Black Friday havde særlige tider.",
        bullets: [
          "POWER Horsens: Grønlandsvej 3C, 8700 Horsens. Se aktuel åbningstid på POWERs butiksside for Horsens.",
          "POWER Aalborg: Løven 25, 9200 Aalborg SV. Se aktuel åbningstid på POWERs butiksside for Aalborg.",
          "Alle butikker og åbningstider: power.dk/find-power-butik.",
        ],
      },
      {
        heading: "Hvad finder du hos POWER?",
        body:
          "POWER henvender sig til kunder, der vil købe elektronik i forskellige prisklasser. Udvalget afhænger af butik og lager, og nogle varer kan kun købes online eller i en bestemt fysisk butik.",
        bullets: [
          "TV, lyd og billede",
          "Hvidevarer til køkken og vaskerum",
          "Computere, tablets og mobiltelefoner",
          "Tilbehør, kabler og gaming",
        ],
      },
      {
        heading: "Sådan vurderer du et POWER-tilbud",
        body:
          "Sammenlign den samlede pris, garantien og leveringsvilkårene, før du køber. En lav pris er ikke altid den bedste handel, hvis montering, fragt eller retur bliver dyrere. Kontroller også, at varen er på lager i den ønskede farve eller størrelse.",
      },
      {
        heading: "Hvorfor viser vi ikke priser fra POWER?",
        body:
          "TilbudJagt viser først priser og konkrete tilbud, når de kommer fra et godkendt partnerfeed. Vi har ikke en offentlig, aktiv partneraftale med POWER, og derfor skal du altid tjekke den aktuelle pris direkte hos POWER. Vi opdaterer siden, hvis der kommer et godkendt feed.",
      },
    ],
    faq: [
      {
        question: "Hvornår åbner POWER?",
        answer:
          "Det afhænger af butikken og dagen. I november 2026 viste POWERs butikssider typisk 10–20 mandag–torsdag, 10–18 fredag og 10–20 lørdag–søndag. På Black Friday og andre kampagnedage kan tiderne være anderledes. Tjek den konkrete butik på power.dk, før du tager af sted.",
      },
      {
        question: "Hvor ligger POWER i Horsens?",
        answer:
          "POWER Horsens ligger på Grønlandsvej 3C, 8700 Horsens. Du kan se den aktuelle åbningstid og vejbeskrivelse på POWERs butiksside for Horsens.",
      },
      {
        question: "Hvor ligger POWER i Aalborg?",
        answer:
          "POWER Aalborg ligger på Løven 25, 9200 Aalborg SV. Tjek POWERs butiksside for Aalborg for aktuelle åbningstider og parkeringsforhold.",
      },
      {
        question: "Har POWER tilbud i dag?",
        answer:
          "POWERs tilbud skifter ofte, og vi viser ikke priser uden et godkendt feed. Tjek POWERs egen webshop eller butikkens aktuelle kampagneside for dagens priser. På TilbudJagt kan du sammenligne andre elektronikbutikker, indtil der kommer et godkendt POWER-feed.",
      },
      {
        question: "Har POWER et officielt affiliate-program?",
        answer:
          "Vi har ikke fundet et offentligt, aktivt affiliate-program for power.dk, som en dansk indholdsside kan tilmelde sig. Derfor bruger vi et almindeligt link uden provision, indtil en godkendt aftale foreligger.",
      },
      {
        question: "Kan jeg finde POWER-tilbud på TilbudJagt?",
        answer:
          "Vi viser kun konkrete tilbud, når de kommer fra et godkendt feed. Indtil da kan du bruge siden til at finde butikken og kontrollere udvalget direkte på power.dk.",
      },
      {
        question: "Hvordan sammenligner jeg POWER med andre butikker?",
        answer:
          "Sammenlign samme modelnummer, garanti, levering og samlet pris. Se også vores sider om Proshop og Gucca, hvis du vil sammenligne flere elektronikbutikker.",
      },
    ],
    sources: [
      { label: "power.dk – forside", url: "https://www.power.dk/", visited: "2026-12-19" },
    ],
    related: [
      { label: "Alle butikker", href: "/butikker" },
      { label: "Mobiltelefoner", href: "/tilbud/mobiltelefoner" },
      { label: "Høretelefoner og headsets", href: "/tilbud/headset" },
      { label: "Proshop", href: "/butikker/proshop" },
      { label: "Gucca.dk", href: "/butikker/gucca" },
      {
        label: "POWER Horsens",
        href: "https://www.power.dk/butik/power-horsens/s-3820/",
      },
      {
        label: "POWER Aalborg",
        href: "https://www.power.dk/butik/power-aalborg/s-3807/",
      },
      {
        label: "POWERs butiksfinder",
        href: "https://www.power.dk/find-power-butik/",
      },
    ],
  },
  elgiganten: {
    title: "Elgiganten tilbud og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se butiksinfo om Elgiganten, produktkategorier og hvordan du sammenligner tilbud på TV, computere, mobil og hvidevarer. Tjek prisen direkte hos Elgiganten.",
    h1: "Elgiganten – tilbud og butiksinfo",
    intro:
      "Elgiganten er en dansk elektronikkæde med fysiske varehuse og webshop. Sortimentet omfatter TV og lyd, computere, mobiltelefoner, hvidevarer og anden forbrugerelektronik. På denne side samler vi praktisk butiksinfo og enkle råd til at vurdere et tilbud, før du tager videre til Elgigantens egen side.",
    sections: [
      {
        heading: "Hvad finder du hos Elgiganten?",
        body:
          "Elgiganten henvender sig til både private og professionelle kunder og dækker et bredt elektroniksortiment. Udvalget kan variere mellem varehusene og webshoppen, så tjek altid den konkrete vare og lagerstatus hos Elgiganten.",
        bullets: [
          "TV, lyd og hjemmebiograf",
          "Computere, skærme og tilbehør",
          "Mobiltelefoner, tablets og wearables",
          "Hvidevarer til køkken og vaskerum",
          "Gaming, smart home og forbrugerelektronik",
        ],
      },
      {
        heading: "Sådan sammenligner du et Elgiganten-tilbud",
        body:
          "Sammenlign samme modelnummer, energiklasse og garantiperiode, før du ser på prisen. Ved større hvidevarer og TV er levering, montering og bortskaffelse af den gamle vare en del af den samlede udgift. Kontroller også, om varen er på lager i den ønskede størrelse eller farve, og læs returvilkårene, hvis du køber online.",
      },
      {
        heading: "Fysiske varehuse og webshop",
        body:
          "Elgiganten har både fysiske varehuse og en webshop. Sortiment og lager kan være forskelligt fra butik til butik, og nogle tilbud gælder kun online eller i en bestemt periode. Brug Elgigantens egen butiksfinder til at finde nærmeste varehus og aktuelle åbningstider, før du tager af sted.",
      },
      {
        heading: "Butiksinfo uden partnerpriser",
        body:
          "TilbudJagt viser kun konkrete priser og tilbud, når de kommer fra et godkendt partnerfeed. Elgiganten er i vores oversigt et almindeligt butikslink uden provision, så du skal altid kontrollere den aktuelle pris, lagerstatus og kampagne direkte hos Elgiganten. Vi opdaterer siden, hvis der kommer et godkendt feed.",
      },
    ],
    faq: [
      {
        question: "Er Elgiganten en godkendt partner på TilbudJagt?",
        answer:
          "Nej. Elgiganten er i vores nuværende oversigt et almindeligt butikslink uden provision. Derfor viser vi ikke et partnerfeed med priser.",
      },
      {
        question: "Kan jeg købe Elgiganten-produkter via TilbudJagt?",
        answer:
          "Nej. Linket fører til Elgigantens egen side, hvor selve købet og betalingen foregår. TilbudJagt viser kun butiksinfo og sender dig videre.",
      },
      {
        question: "Hvilke produkter sælger Elgiganten?",
        answer:
          "Sortimentet omfatter blandt andet TV, lyd, computere, mobiltelefoner, hvidevarer, gaming og smart home. Det aktuelle udvalg kan variere mellem varehuse og webshop.",
      },
      {
        question: "Hvor finder jeg Elgigantens åbningstider?",
        answer:
          "Brug Elgigantens officielle butiksfinder eller den enkelte butiksside. Åbningstider kan ændre sig på helligdage, i ferier og ved særlige kampagner.",
      },
      {
        question: "Hvorfor viser TilbudJagt ikke priser fra Elgiganten?",
        answer:
          "Vi viser først priser, når de kommer fra et godkendt partnerfeed. Indtil da skal du tjekke den aktuelle pris direkte på Elgigantens side.",
      },
    ],
    sources: [
      { label: "elgiganten.dk – forside", url: "https://www.elgiganten.dk/", visited: "2026-12-19" },
    ],
    related: [
      { label: "POWER", href: "/butikker/power" },
      { label: "Proshop", href: "/butikker/proshop" },
      { label: "Gucca.dk", href: "/butikker/gucca" },
      { label: "Høretelefoner og headsets", href: "/tilbud/headset" },
      { label: "Alle butikker", href: "/butikker" },
    ],
  },
  loevbjerg: {
    title: "Løvbjerg tilbud og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se Løvbjergs butiksinfo, kategorier og hvordan du finder de aktuelle tilbudsaviser. Sammenlign dagligvarer og spar hos TilbudJagt.dk.",
    intro:
      "Løvbjerg er en dansk supermarkedskæde med lokale butikker og et sortiment af dagligvarer og friske varer. Mange kunder leder efter ugens tilbudsavis, og på denne side samler vi den information, der gør det lettere at bruge butikken.",
    sections: [
      {
        heading: "Dagligvarer og friske varer",
        body:
          "Sortimentet dækker typisk hverdagens indkøb, frugt og grønt, brød, mejeri og andre fødevarer. Det konkrete udvalg kan variere mellem butikker og uger, så tjek altid den lokale butiks oplysninger.",
      },
      {
        heading: "Sådan finder du Løvbjergs tilbud",
        body:
          "Løvbjerg offentliggør løbende tilbudsaviser og kampagner. Sammenlign priserne med dine sædvanlige indkøb, og vær opmærksom på, at en tilbudspris kan være begrænset til en bestemt periode eller butik.",
        bullets: [
          "Se butikkens aktuelle tilbudsavis",
          "Kontroller gyldighedsperiode og lokale forskelle",
          "Sammenlign enhedsprisen, ikke kun den samlede pris",
        ],
      },
      {
        heading: "Derfor er Løvbjerg i butiksoversigten",
        body:
          "Vi viser butikken som et almindeligt link uden provision, fordi vi ikke har en godkendt partneraftale. Det betyder, at du kan bruge siden som et opslagsværk, men at vi ikke kan vise et bekræftet partnerfeed med priser.",
      },
    ],
    faq: [
      {
        question: "Hvor finder jeg Løvbjergs tilbudsavis?",
        answer:
          "Den aktuelle tilbudsavis findes normalt via Løvbjergs egen hjemmeside eller i butikken. Tjek gyldighedsperioden, før du tager afsted.",
      },
      {
        question: "Har TilbudJagt et partnerfeed fra Løvbjerg?",
        answer:
          "Nej. Vi har ikke en godkendt partneraftale med Løvbjerg, så siden er et almindeligt butiksopslag uden provision.",
      },
      {
        question: "Kan jeg sammenligne Løvbjerg med andre supermarkeder?",
        answer:
          "Ja. Se vores sider om Netto og andre dagligvarebutikker for at sammenligne butikstyper, udvalg og tilbudsformer.",
      },
    ],
    related: [
      { label: "Netto", href: "/butikker/netto" },
      { label: "JYSK", href: "/butikker/jysk" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  matas: {
    title: "Matas tilbud, butikker og produkter 2026 | TilbudJagt.dk",
    description:
      "Se butiksinfo om Matas, produktkategorier og hvordan du vurderer tilbud på hudpleje, makeup og parfume. Tjek prisen direkte hos Matas.",
    h1: "Matas – tilbud, butikker og produkter",
    intro:
      "Matas er en dansk skønhedskæde med kosmetik, hudpleje, parfume, hårpleje og helseprodukter. Sortimentet omfatter både kendte mærker og Matas' egne serier, og det findes i butikker over hele landet samt på matas.dk. På denne side samler vi praktisk butiksinfo og råd, så du lettere kan vurdere et tilbud, før du køber.",
    sections: [
      {
        heading: "Hvad finder du hos Matas?",
        body:
          "Matas dækker både daglig pleje og mere specialiserede produkter. Udvalget kan variere mellem butikker og webshop, så tjek altid den konkrete vare, størrelse og lagerstatus hos Matas.",
        bullets: [
          "Forsiden oplyser fri fragt til Matas-butikkerne, afsendelse af 95 % af pakkerne samme dag og 30 dages returret (set 19. december 2026).",
          "Rens, fugt og ansigtspleje",
          "Makeup, negle og farveprodukter",
          "Parfume og dufte",
          "Hårpleje og styling",
          "Helseprodukter, solbeskyttelse og tilbehør",
        ],
      },
      {
        heading: "Sådan vælger du hudpleje og makeup",
        body:
          "Tag udgangspunkt i din hudtype og de ingredienser, du allerede ved, at din hud tåler. Hvis du er i tvivl, kan du sammenligne produktets formål, tekstur og vejledning frem for at gå efter den laveste pris alene. Test nye produkter forsigtigt, og følg butikkens anvisninger og returvilkår, hvis noget ikke passer til dig.",
      },
      {
        heading: "Sådan vurderer du et Matas-tilbud",
        body:
          "Sammenlign prisen pr. milliliter eller styk, især ved flerpakker, rejseversioner og gaveæsker. Kontroller også holdbarhed, hudtype og om produktet er det samme som i din sædvanlige rutine. Et godt tilbud er først godt, når varen passer til dit behov og stadig er tilgængelig i den ønskede størrelse.",
      },
      {
        heading: "Butikker, webshop og kundeservice",
        body:
          "Matas har fysiske butikker i hele Danmark og en webshop. Åbningstider, udvalg og lager kan variere fra butik til butik, så brug Matas' egen butiksfinder, før du tager af sted. Køb, levering, retur og eventuel kundeservice foregår hos Matas.",
      },
      {
        heading: "Butiksinfo uden partnerpriser",
        body:
          "Vi viser kun konkrete priser, når de kommer fra et godkendt partnerfeed. Matas er i vores oversigt et almindeligt butikslink uden provision, så du skal altid kontrollere den aktuelle pris og kampagne direkte hos Matas.",
      },
    ],
    faq: [
      {
        question: "Har Matas et affiliate-program?",
        answer:
          "Vi har ikke en godkendt partneraftale med Matas i vores nuværende oversigt. Derfor vises butikken som et direkte link uden provision.",
      },
      {
        question: "Kan jeg købe Matas-produkter via TilbudJagt?",
        answer:
          "Nej. Linket fører til Matas' egen side, hvor selve købet og betalingen foregår. TilbudJagt viser butiksinfo og sender dig videre.",
      },
      {
        question: "Hvilke produktkategorier har Matas?",
        answer:
          "Matas dækker blandt andet hudpleje, makeup, parfume, hårpleje og helseprodukter. Se butikkens aktuelle kategorier, da udvalget kan variere mellem butikker og webshop.",
      },
      {
        question: "Hvor finder jeg Matas' åbningstider?",
        answer:
          "Brug Matas' officielle butiksfinder eller den enkelte butiksside. Åbningstider kan ændre sig på helligdage, i ferier og ved særlige kampagner.",
      },
      {
        question: "Hvorfor viser TilbudJagt ikke priser fra Matas?",
        answer:
          "Vi viser først priser, når de kommer fra et godkendt partnerfeed. Indtil da skal du tjekke den aktuelle pris direkte på Matas' side.",
      },
    ],
    shipping: {
      text: "Forsiden oplyser fri fragt til Matas-butikkerne, afsendelse af 95 % af pakkerne samme dag og 30 dages returret.",
      set: "2026-12-19",
    },
    sources: [
      { label: "matas.dk – forside", url: "https://www.matas.dk/", visited: "2026-12-19" },
    ],
    related: [
      { label: "Sephora", href: "/butikker/sephora" },
      { label: "Boozt", href: "/butikker/boozt" },
      { label: "Gucca.dk", href: "/butikker/gucca" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  sephora: {
    title: "Sephora tilbud og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se Sephora butiksinfo, kategorier og hvordan du finder aktuelle tilbud på makeup, hudpleje og parfume. Spar hos TilbudJagt.dk.",
    intro:
      "Sephora er en international skønhedskæde med makeup, hudpleje, parfume og hårpleje fra mange forskellige brands. I Danmark findes både fysiske butikker og en online shop, og udvalget kan variere mellem kanalerne.",
    sections: [
      {
        heading: "Et bredt skønhedsudvalg",
        body:
          "Sephora henvender sig både til dig, der leder efter et bestemt brand, og til dig, der vil sammenligne flere produkter inden for samme kategori. Sortimentet kan ændre sig med sæsonen.",
        bullets: [
          "Forsiden viser fri fragt over 450 kr. (set 19. december 2026).",
          "Makeup og farveprodukter",
          "Hudpleje og rens",
          "Parfume og dufte",
          "Hårpleje og værktøj",
        ],
      },
      {
        heading: "Sådan finder du et godt Sephora-køb",
        body:
          "Tjek størrelse, holdbarhed og om produktet findes i en rejseversion eller gavepakke. Sammenlign prisen pr. milliliter, og læs ingredienslisten, hvis du har følsom hud.",
      },
      {
        heading: "Butiksinfo uden partnerpriser",
        body:
          "Vi har ikke en godkendt partneraftale med Sephora og viser derfor ikke et partnerfeed med priser. Siden er et almindeligt butiksopslag, og du skal altid kontrollere sortiment og pris hos Sephora.",
      },
    ],
    faq: [
      {
        question: "Har Sephora et affiliate-program i Danmark?",
        answer:
          "Vi har ikke en godkendt aftale i vores nuværende oversigt. Derfor er linket et almindeligt butikslink uden provision.",
      },
      {
        question: "Kan jeg sammenligne Sephora og Matas?",
        answer:
          "Ja. Se vores Matas-side og sammenlign kategorier, mærker og priser på de produkter, du overvejer.",
      },
      {
        question: "Er alle Sephora-produkter på lager?",
        answer:
          "Lagerstatus kan variere mellem butik og webshop. Tjek den konkrete vare på Sephoras egen side.",
      },
    ],
    shipping: {
      text: "Forsiden viser fri fragt over 450 kr..",
      set: "2026-12-19",
    },
    sources: [
      { label: "sephora.dk – forside", url: "https://www.sephora.dk/", visited: "2026-12-19" },
    ],
    related: [
      { label: "Matas", href: "/butikker/matas" },
      { label: "Boozt", href: "/butikker/boozt" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  boligcenter: {
    title: "Boligcenter.dk tilbud og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se Boligcenter.dk butiksinfo, kategorier og hvordan du finder aktuelle tilbud på møbler, bolig og have. Spar hos TilbudJagt.dk.",
    intro:
      "Boligcenter.dk samler møbler, belysning, haveartikler, værktøj og udstyr til hjem, have og fritid. Siden henvender sig til dig, der vil finde flere boligprodukter samlet ét sted.",
    sections: [
      {
        heading: "Møbler, bolig og have",
        body:
          "Udvalget spænder over både større møbler og mindre boligartikler. Kontroller mål, materiale og leveringsvilkår, især hvis du køber møbler, der skal samles eller leveres.",
        bullets: [
          "Møbler og opbevaring",
          "Belysning og interiør",
          "Haveartikler og udemøbler",
          "Værktøj og fritidsudstyr",
        ],
      },
      {
        heading: "Sådan vurderer du et boligkøb",
        body:
          "Sammenlign målene med dit rum, og tjek om fragt, montering og retur er inkluderet. En lav varepris kan blive dyrere, hvis leveringen eller returneringen koster ekstra.",
      },
      {
        heading: "Butiksinfo uden partnerpriser",
        body:
          "Vi har ikke en godkendt partneraftale med Boligcenter.dk og viser derfor ikke et partnerfeed med priser. Brug siden som et butiksopslag og kontroller altid aktuelle oplysninger hos Boligcenter.dk.",
      },
    ],
    faq: [
      {
        question: "Har Boligcenter.dk et affiliate-program?",
        answer:
          "Vi har ikke en godkendt aftale i vores nuværende oversigt. Derfor vises butikken som et direkte link uden provision.",
      },
      {
        question: "Kan jeg købe møbler via TilbudJagt?",
        answer:
          "Nej. Linket fører til Boligcenter.dk, hvor selve købet foregår.",
      },
      {
        question: "Hvordan sammenligner jeg boligprodukter?",
        answer:
          "Sammenlign mål, materiale, fragt og samlet pris. Se også vores JYSK-side, hvis du vil sammenligne flere boligbutikker.",
      },
    ],
    related: [
      { label: "JYSK", href: "/butikker/jysk" },
      { label: "Luftrensere", href: "/tilbud/luftrensere" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  proshop: {
    title: "Proshop tilbud, computere og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se Proshop tilbud på computere, TV, mobil og elektronik. Sammenlign priser fra partnerfeed, og læs hvad du bør kontrollere før køb.",
    h1: "Proshop – tilbud, computere og butiksinfo",
    intro:
      "Proshop er en dansk onlinebutik med computere, elektronik, hvidevarer og tilbehør. På denne side kan du sammenligne et udvalg af Proshops produkter fra et godkendt partnerfeed og finde vej til butikkens aktuelle priser. Udvalget spænder fra komponenter og bærbare computere til TV, mobiltelefoner og kontorudstyr.",
    sections: [
      {
        heading: "Hvad finder du hos Proshop?",
        body:
          "Proshop dækker både hardware og tilbehør. Udvalget på TilbudJagt kommer fra et godkendt partnerfeed, men det er stadig butikkens egen side, der har den endelige pris og lagerstatus.",
        bullets: [
          "Bærbare og stationære computere",
          "Komponenter, skærme og tilbehør",
          "TV, lyd og hjemmebiograf",
          "Mobiltelefoner, tablets og wearables",
          "Printere, kontorudstyr og gaming",
        ],
      },
      {
        heading: "Sådan vælger du en computer",
        body:
          "Start med dit behov: almindeligt kontorarbejde, studier, gaming eller tungt kreativt arbejde stiller forskellige krav. Sammenlign processor, hukommelse, lagerplads og skærm, og kontroller, om der er mulighed for at opgradere senere. Læs også om garanti, levering og retur, før du vælger model.",
      },
      {
        heading: "Sådan sammenligner du Proshop-priser",
        body:
          "Kontroller modelnummer, garanti og levering, før du køber. Sammenlign også med andre butikker, hvis du leder efter en bestemt vare, da priser og lager kan ændre sig hurtigt. En lav pris er ikke altid den bedste handel, hvis fragt, montering eller retur bliver dyrere.",
      },
      {
        heading: "Partnerlink og gennemsigtighed",
        body:
          "Proshop er en godkendt partner. Når du klikker på et produktlink, kan TilbudJagt modtage en provision, hvis du gennemfører et køb. Prisen for dig ændres ikke, og vi viser kun produkter fra det godkendte feed.",
      },
    ],
    faq: [
      {
        question: "Er Proshop en godkendt partner?",
        answer:
          "Ja. Proshop er en godkendt partner, og produktlinkene er affiliate-links. Det fremgår også af siden, at TilbudJagt kan modtage provision.",
      },
      {
        question: "Hvor opdaterede er Proshop-priserne?",
        answer:
          "Priserne kommer fra et partnerfeed og kan ændre sig. Kontroller altid den endelige pris og lagerstatus på Proshops produktside.",
      },
      {
        question: "Kan jeg købe direkte på TilbudJagt?",
        answer:
          "Nej. TilbudJagt viser produkter og priser, men købet gennemføres hos Proshop.",
      },
      {
        question: "Hvordan vælger jeg den rigtige computer?",
        answer:
          "Tag udgangspunkt i dit behov og sammenlign processor, hukommelse, lagerplads og skærm. Læs Proshops produktbeskrivelse og kontakt butikken, hvis du er i tvivl om en model.",
      },
      {
        question: "Hvor finder jeg levering og garanti?",
        answer:
          "Levering, garanti og retur er bestemt af Proshop. Se butikkens egne vilkår på produktsiden eller kundeservicesiden, før du bestiller.",
      },
    ],
    sources: [
      { label: "proshop.dk – forside", url: "https://www.proshop.dk/", visited: "2026-12-19" },
    ],
    related: [
      { label: "Elgiganten", href: "/butikker/elgiganten" },
      { label: "POWER", href: "/butikker/power" },
      { label: "Gucca.dk", href: "/butikker/gucca" },
      { label: "Mobiltelefoner", href: "/tilbud/mobiltelefoner" },
      { label: "Blæk og printertilbehør", href: "/tilbud/printere-og-blaek" },
    ],
  },
  boozt: {
    title: "Boozt tilbud og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se Boozt butiksinfo, kategorier og hvordan du finder aktuelle tilbud på mode, sko og accessories. Spar hos TilbudJagt.dk.",
    intro:
      "Boozt er en nordisk onlinebutik med mode, skønhed og accessories fra forskellige brands. Sortimentet henvender sig til både mænd, kvinder og børn, og udvalget kan variere mellem markederne.",
    sections: [
      {
        heading: "Mode og accessories",
        body:
          "Boozt samler tøj, sko og accessories fra flere prisniveauer. Kontroller størrelsesguide, materiale og returvilkår, før du bestiller, især hvis du køber tøj, der skal passe præcist.",
        bullets: [
          "Forsiden oplyser fri fragt ved køb over 499 kr., levering på 1–2 hverdage og gratis retur inden for 30 dage (set 19. december 2026).",
          "Tøj til hverdag og fest",
          "Sko og sneakers",
          "Tasker og accessories",
          "Skønhedsprodukter",
        ],
      },
      {
        heading: "Sådan vurderer du et Boozt-tilbud",
        body:
          "Sammenlign den samlede pris inklusive fragt og eventuel retur. Se også på størrelser og farver, da et godt tilbud kun er godt, hvis varen passer.",
      },
      {
        heading: "Butiksinfo uden partnerpriser",
        body:
          "Vi har ikke en godkendt partneraftale med Boozt i vores nuværende oversigt og viser derfor ikke et partnerfeed med priser. Siden er et almindeligt butiksopslag.",
      },
    ],
    faq: [
      {
        question: "Har Boozt et affiliate-program?",
        answer:
          "Vi har ikke en godkendt aftale i vores nuværende oversigt. Derfor er linket et almindeligt butikslink uden provision.",
      },
      {
        question: "Kan jeg returnere en vare til Boozt?",
        answer:
          "Det afhænger af Boozts returvilkår og marked. Læs betingelserne på Boozts egen side, før du køber.",
      },
      {
        question: "Hvordan finder jeg min størrelse?",
        answer:
          "Brug Boozts størrelsesguide på produktsiden og sammenlign med dine egne mål. Størrelser kan variere mellem brands.",
      },
    ],
    shipping: {
      text: "Forsiden oplyser fri fragt ved køb over 499 kr., levering på 1–2 hverdage og gratis retur inden for 30 dage.",
      set: "2026-12-19",
    },
    sources: [
      { label: "boozt.com – forside", url: "https://www.boozt.com/dk/da", visited: "2026-12-19" },
    ],
    related: [
      { label: "Matas", href: "/butikker/matas" },
      { label: "Sephora", href: "/butikker/sephora" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  gucca: {
    title: "Gucca.dk tilbud, film og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se Gucca.dk tilbud på film, spil, elektronik, bøger og gaver. Sammenlign priser fra partnerfeed, og læs hvad du bør kontrollere før køb.",
    h1: "Gucca.dk – tilbud, film og butiksinfo",
    intro:
      "Gucca.dk er et dansk online stormagasin med et bredt sortiment af film, spil, elektronik, bøger og gaver. Butikken oplyser selv, at sortimentet omfatter mere end 150.000 produkter, og at det opdateres løbende. På denne side kan du sammenligne et udvalg fra det godkendte partnerfeed og finde vej til butikkens aktuelle priser.",
    sections: [
      {
        heading: "Hvad finder du hos Gucca.dk?",
        body:
          "Gucca henvender sig til dig, der vil finde flere produkttyper samlet. Udvalget kan være meget bredt, så brug søgningen og kategorierne for at finde den relevante vare. Tjek altid udgave, sprog og lagerstatus på den konkrete produktside.",
        bullets: [
          "Butikken oplyser på forsiden, at der er 100 dages returret (set 19. december 2026).",
          "Film og serier",
          "Spil og gaming",
          "Elektronik og tilbehør",
          "Bøger og gaver",
        ],
      },
      {
        heading: "Sådan vælger du film og spil",
        body:
          "Kontroller format, region og sprog, især ved film og spil. Ved film kan der være forskel på DVD, Blu-ray og 4K, ligesom undertekster og tale kan variere. Ved spil skal du tjekke platform, aldersgrænse og om der kræves internetadgang eller et abonnement.",
      },
      {
        heading: "Sådan sammenligner du Gucca-priser",
        body:
          "Kontroller udgave, platform og sprog, især ved film og spil. Sammenlign den samlede pris inklusive fragt og leveringstid, før du bestiller. En limited edition eller importudgave kan være dyrere end en almindelig udgave, så sammenlign samme produkt og version.",
      },
      {
        heading: "Partnerlink og gennemsigtighed",
        body:
          "Gucca.dk er en godkendt partner. Når du klikker på et produktlink, kan TilbudJagt modtage en provision, hvis du gennemfører et køb. Prisen for dig ændres ikke.",
      },
    ],
    faq: [
      {
        question: "Er Gucca.dk en godkendt partner?",
        answer:
          "Ja. Gucca.dk er en godkendt partner, og produktlinkene er affiliate-links. Det fremgår af siden, at TilbudJagt kan modtage provision.",
      },
      {
        question: "Hvor opdaterede er Gucca-priserne?",
        answer:
          "Priserne kommer fra et partnerfeed og kan ændre sig. Kontroller altid den endelige pris og lagerstatus på Guccas produktside.",
      },
      {
        question: "Kan jeg købe film og spil direkte på TilbudJagt?",
        answer:
          "Nej. TilbudJagt viser produkter og priser, men købet gennemføres hos Gucca.dk.",
      },
      {
        question: "Hvordan ved jeg, om en film eller et spil passer til mit udstyr?",
        answer:
          "Kontroller format, region og platform på Guccas produktside. Ved spil skal du også tjekke aldersgrænse og eventuelle krav om internet eller abonnement.",
      },
      {
        question: "Hvor finder jeg levering og retur hos Gucca.dk?",
        answer:
          "Levering, retur og eventuel garanti er bestemt af Gucca.dk. Læs butikkens egne vilkår på produktsiden eller kundeservicesiden, før du bestiller.",
      },
    ],
    shipping: {
      text: "Butikken oplyser på forsiden, at der er 100 dages returret.",
      set: "2026-12-19",
    },
    sources: [
      { label: "gucca.dk – forside", url: "https://www.gucca.dk/", visited: "2026-12-19" },
    ],
    related: [
      { label: "Spil og gaming", href: "/tilbud/spil-og-gaming" },
      { label: "Proshop", href: "/butikker/proshop" },
      { label: "Elgiganten", href: "/butikker/elgiganten" },
      { label: "Alle butikker", href: "/butikker" },
    ],
  },
  jysk: {
    title: "JYSK tilbud og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se JYSK butiksinfo, kategorier og hvordan du finder aktuelle tilbud på møbler, sengelinned og boligartikler. Spar hos TilbudJagt.dk.",
    intro:
      "JYSK er en international boligkæde med møbler, sengelinned, tekstiler og udstyr til hjem og have. Butikkerne findes både fysisk og online, og sortimentet er kendetegnet ved boligartikler i forskellige prisklasser.",
    sections: [
      {
        heading: "Møbler og boligartikler",
        body:
          "JYSK dækker blandt andet soveværelse, stue, badeværelse og have. Mål og materiale er vigtige, især når du køber møbler eller tekstiler, der skal passe til et bestemt rum.",
        bullets: [
          "Møbler og opbevaring",
          "Sengelinned og tekstiler",
          "Badeværelse og køkken",
          "Møbler og udstyr til haven",
        ],
      },
      {
        heading: "Sådan vurderer du et JYSK-tilbud",
        body:
          "Sammenlign mål, materiale og samlet pris inklusive levering. Kontroller også, om varen kan returneres i en fysisk butik, hvis du køber online.",
      },
      {
        heading: "Butiksinfo uden partnerpriser",
        body:
          "Vi har ikke en godkendt partneraftale med JYSK og viser derfor ikke et partnerfeed med priser. Siden er et almindeligt butiksopslag, og du skal altid kontrollere aktuelle oplysninger hos JYSK.",
      },
    ],
    faq: [
      {
        question: "Har JYSK et affiliate-program?",
        answer:
          "Vi har ikke en godkendt aftale i vores nuværende oversigt. Derfor vises butikken som et direkte link uden provision.",
      },
      {
        question: "Kan jeg købe JYSK-møbler via TilbudJagt?",
        answer:
          "Nej. Linket fører til JYSK, hvor selve købet foregår.",
      },
      {
        question: "Hvordan finder jeg målene på et møbel?",
        answer:
          "Se målene på JYSKs produktside, og sammenlign dem med dit rum, før du bestiller.",
      },
    ],
    sources: [
      { label: "jysk.dk – forside", url: "https://jysk.dk/", visited: "2026-12-19" },
    ],
    related: [
      { label: "Dyson", href: "/butikker/dyson" },
      { label: "Luftrensere", href: "/tilbud/luftrensere" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  netto: {
    title: "Netto tilbud og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se Netto butiksinfo, kategorier og hvordan du finder de aktuelle ugentlige tilbud. Sammenlign dagligvarer og spar hos TilbudJagt.dk.",
    intro:
      "Netto er en dansk discountkæde med mange lokale butikker. Sortimentet dækker dagligvarer, friske varer, brød og basisvarer til hverdagen, og butikkerne har løbende ugentlige tilbud.",
    sections: [
      {
        heading: "Dagligvarer til hverdagen",
        body:
          "Netto er især kendt for et enkelt sortiment og skiftende tilbud. Udvalget kan variere mellem butikker, og nogle varer er kun tilgængelige i en begrænset periode.",
        bullets: [
          "Frugt og grønt",
          "Brød og mejeri",
          "Kolonial og frosne varer",
          "Rengøring og husholdning",
        ],
      },
      {
        heading: "Sådan finder du Nettos ugentlige tilbud",
        body:
          "Netto offentliggør ugentlige tilbud og tilbudsaviser. Sammenlign enhedsprisen og tjek gyldighedsperioden, før du planlægger dit indkøb.",
        bullets: [
          "Se den aktuelle tilbudsavis",
          "Kontroller gyldighed og lokale forskelle",
          "Sammenlign med dine sædvanlige indkøb",
        ],
      },
      {
        heading: "Butiksinfo uden partnerpriser",
        body:
          "Vi har ikke en godkendt partneraftale med Netto og viser derfor ikke et partnerfeed med priser. Siden er et almindeligt butiksopslag.",
      },
    ],
    faq: [
      {
        question: "Hvor finder jeg Nettos tilbudsavis?",
        answer:
          "Den aktuelle tilbudsavis findes normalt via Nettos egen side eller i butikken. Tjek gyldighedsperioden, før du tager afsted.",
      },
      {
        question: "Har TilbudJagt et partnerfeed fra Netto?",
        answer:
          "Nej. Vi har ikke en godkendt partneraftale med Netto, så siden er et almindeligt butiksopslag uden provision.",
      },
      {
        question: "Kan jeg sammenligne Netto med andre supermarkeder?",
        answer:
          "Ja. Se vores side om Løvbjerg og andre dagligvarebutikker for at sammenligne butikstyper og tilbudsformer.",
      },
    ],
    sources: [
      { label: "netto.dk – forside", url: "https://netto.dk/", visited: "2026-12-19" },
    ],
    related: [
      { label: "Matas", href: "/butikker/matas" },
      { label: "JYSK", href: "/butikker/jysk" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  "global-urban-jewelry": {
    title: "Global Urban Jewelry smykker og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se butiksinfo om Global Urban Jewelry, vandfaste smykker i guld- og sølvlook, materialer og hvordan du vælger ringe, øreringe og halskæder.",
    intro:
      "Global Urban Jewelry er en dansk smykkebrand med vandfaste smykker i guld- og sølvlook. Sortimentet omfatter ringe, øreringe, halskæder og armbånd i flere kollektioner. På denne side samler vi den praktiske butiksinfo, så du lettere kan vurdere, om et smykke passer til din stil og dit brug.",
    sections: [
      {
        heading: "Hvad finder du hos Global Urban Jewelry?",
        body:
          "Butikken henvender sig til kunder, der ønsker smykker til hverdagen og til særlige anledninger. Udvalget kan variere mellem kollektionerne, så tjek altid den aktuelle vare og størrelse hos butikken.",
        bullets: [
          "Ringe i forskellige størrelser og designs",
          "Øreringe, herunder modeller til både hverdag og fest",
          "Halskæder og vedhæng",
          "Armbånd og andre accessories",
        ],
      },
      {
        heading: "Sådan vælger du et smykke, der holder",
        body:
          "Vælg størrelse og materiale efter dit daglige brug. Vandfaste smykker er beregnet til mere aktiv brug end almindelige smykker, men de skal stadig passes efter butikkens plejeanvisning. Undgå unødvendig kontakt med parfume, creme og stærke rengøringsmidler, og tør smykket efter bad, hvis butikken anbefaler det.",
      },
      {
        heading: "Sådan bruger du siden, før du køber",
        body:
          "Vi viser butiksinfo og et link videre til Global Urban Jewelry. Pris, lager, levering og retur bestemmes af butikken og kan ændre sig. Kontroller derfor altid den aktuelle pris og de gældende vilkår direkte hos butikken, før du gennemfører et køb.",
      },
    ],
    faq: [
      {
        question: "Er Global Urban Jewelrys smykker vandfaste?",
        answer:
          "Butikken beskriver sine smykker som vandfaste. Det betyder dog ikke, at alle materialer tåler alle former for vand og kemikalier. Følg butikkens plejeanvisning, og kontakt butikken, hvis du er i tvivl om et bestemt materiale.",
      },
      {
        question: "Kan jeg købe ringe og halskæder hos Global Urban Jewelry?",
        answer:
          "Ja. Sortimentet omfatter blandt andet ringe, øreringe, halskæder og armbånd. Se den aktuelle kollektion og størrelsesguide hos butikken, da udvalget kan ændre sig.",
      },
      {
        question: "Får TilbudJagt provision, når jeg klikker videre?",
        answer:
          "Nogle links på TilbudJagt er kommercielle partnerlinks. Hvis du klikker videre og køber hos butikken, kan vi modtage en provision uden ekstra omkostning for dig. Prisen hos butikken ændres ikke.",
      },
    ],
    sources: [
      { label: "globalurbanjewelry.dk – forside", url: "https://globalurbanjewelry.dk/", visited: "2026-12-19" },
    ],
    related: [
      { label: "Topsko.dk", href: "/butikker/topsko" },
      { label: "Boozt", href: "/butikker/boozt" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  cleanstream: {
    title: "Cleanstream kalkopløser og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se butiksinfo om Cleanstream, en elektronisk kalkopløser til enfamiliehuse, og læs hvad du bør undersøge før køb og installation.",
    intro:
      "Cleanstream er en dansk butik med en elektronisk kalkopløser til enfamiliehuse. Ifølge butikken kan enheden monteres uden VVS-hjælp og skal give mindre kalk, lettere rengøring og mindre slid på husholdningsapparater. Her samler vi den praktiske information, du bør kende, før du vurderer produktet.",
    sections: [
      {
        heading: "Hvad er en elektronisk kalkopløser?",
        body:
          "En kalkopløser er et hjælpemiddel til boliger med hårdt vand. Cleanstream beskriver sin løsning som en elektronisk enhed til enfamiliehuse. Effekten afhænger af vandkvalitet, installation og brug, så sammenlign altid oplysningerne fra butikken med din egen boligs forhold.",
      },
      {
        heading: "Sådan vurderer du løsningen før køb",
        body:
          "Undersøg, om enheden passer til din boligs vandinstallation, og læs monterings- og vedligeholdelsesvejledningen. Spørg butikken, hvis du er i tvivl om garantien, returneringsretten eller hvordan enheden fungerer sammen med eksisterende hårde hvidevarer. En lavere pris er ikke det eneste kriterium, hvis installation eller service bliver besværlig.",
        bullets: [
          "Kontroller boligens vandtype og installation",
          "Læs butikkens monterings- og plejevejledning",
          "Sammenlign garanti, returret og samlet pris",
          "Spørg butikken, hvis du er i tvivl om effekten",
        ],
      },
      {
        heading: "Sådan bruger du TilbudJagt-siden",
        body:
          "Vi formidler butiksinfo og et link videre til Cleanstream. Vi opfinder ikke priser eller effektmål, og konkrete påstande om besparelser skal altid dokumenteres af butikken selv. Kontroller derfor produktets aktuelle beskrivelse, pris og vilkår direkte hos Cleanstream.",
      },
    ],
    faq: [
      {
        question: "Kræver Cleanstream professionel installation?",
        answer:
          "Cleanstream beskriver sin kalkopløser som en enhed, der kan monteres uden VVS-hjælp. Følg butikkens installationsvejledning, og kontakt butikken, hvis din bolig har en usædvanlig vandinstallation.",
      },
      {
        question: "Kan Cleanstream fjerne kalk i hele boligen?",
        answer:
          "Det afhænger af produktets funktion og boligens forhold. Læs butikkens konkrete beskrivelse, og spørg butikken, hvis du har brug for at vide, hvordan enheden passer til dit vand og dine hvidevarer.",
      },
      {
        question: "Hvor køber jeg Cleanstream?",
        answer:
          "Du kan bruge linket på denne side til at gå videre til Cleanstreams butik. Pris, lager og levering vises og opdateres af butikken selv.",
      },
    ],
    related: [
      { label: "CopenhagenPure", href: "/butikker/copenhagenpure" },
      { label: "House Lab", href: "/butikker/house-lab" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  "house-lab": {
    title: "House Lab møbler og boligtilbehør 2026 | TilbudJagt.dk",
    description:
      "Se butiksinfo om House Lab, møbler, belysning, tekstiler og boligtilbehør med personligt design, og læs hvad du bør overveje før køb.",
    intro:
      "House Lab er en dansk boligbutik med møbler, belysning, tekstiler og boligtilbehør. Sortimentet er kendetegnet ved design, der skal give hjemmet et personligt præg. På denne side samler vi den praktiske butiksinfo, så du lettere kan vurdere, om en vare passer til din bolig og dine behov.",
    sections: [
      {
        heading: "Hvad finder du hos House Lab?",
        body:
          "Butikken henvender sig til kunder, der vil indrette hjemmet med både funktionelle og dekorative elementer. Det konkrete udvalg kan ændre sig, så tjek altid mål, materiale, farve og lagerstatus hos butikken.",
        bullets: [
          "Møbler til stue, spisestue og soveværelse",
          "Belysning og lamper",
          "Tekstiler som plaider, puder og tæpper",
          "Dekoration og praktisk boligtilbehør",
        ],
      },
      {
        heading: "Sådan planlægger du et køb",
        body:
          "Mål området, før du vælger møbler eller belysning. Kontroller målene på varen, om den skal samles, og hvordan den leveres. Sammenlign den samlede pris inklusive fragt med andre boligbutikker, og læs butikkens retur- og garantivilkår, før du bestiller.",
      },
      {
        heading: "Sådan bruger du siden",
        body:
          "TilbudJagt viser butiksinfo og et link videre til House Lab. Vi viser ikke aktuelle priser fra butikken, medmindre de kommer fra et godkendt partnerfeed. Kontroller derfor altid den aktuelle pris og lagerstatus direkte hos House Lab.",
      },
    ],
    faq: [
      {
        question: "Hvilke typer produkter sælger House Lab?",
        answer:
          "House Lab sælger møbler, belysning, tekstiler og boligtilbehør. Se butikkens aktuelle kategorier for at finde det nyeste udvalg.",
      },
      {
        question: "Kan jeg se priser på House Lab via TilbudJagt?",
        answer:
          "Vi viser kun priser, når de kommer fra et godkendt partnerfeed. Ellers skal du kontrollere den aktuelle pris direkte på House Labs side.",
      },
      {
        question: "Hvad skal jeg tjekke før jeg køber møbler?",
        answer:
          "Mål, materiale, samlingskrav, levering, garanti og returret er vigtige at kontrollere. Læs også butikkens beskrivelse af varen, så du ikke sammenligner forskellige størrelser eller kvaliteter.",
      },
    ],
    related: [
      { label: "JYSK", href: "/butikker/jysk" },
      { label: "Boligcenter", href: "/butikker/boligcenter" },
      { label: "CopenhagenPure", href: "/butikker/copenhagenpure" },
      { label: "Alle butikker", href: "/butikker" },
    ],
  },
  ampmshop: {
    title: "AMPMshop.dk pulver og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se butiksinfo om AMPMshop.dk, et plantebaseret all-in-one pulver med ærte- og risprotein, vitaminer, mineraler og greens til hverdagen.",
    intro:
      "AMPMshop.dk er en dansk butik med et plantebaseret all-in-one pulver. Ifølge butikken indeholder produktet ærte- og risprotein, vitaminer, mineraler og greens til hverdagen. Her samler vi den praktiske information, du bør kende, før du vurderer, om produktet passer til dine behov.",
    sections: [
      {
        heading: "Hvad er et all-in-one pulver?",
        body:
          "Et all-in-one pulver er et pulver, der blandes med vand eller en anden drik. AMPMshop beskriver sit produkt som plantebaseret og med flere ingredienser i samme produkt. Læs ingredienslisten og næringsindholdet på butikkens side, så du ved præcis, hvad du får.",
      },
      {
        heading: "Sådan sammenligner du pulveret med andre produkter",
        body:
          "Sammenlign indhold pr. portion, proteinmængde, vitaminer og mineraler samt antal portioner pr. pakke. Kontroller også, om produktet indeholder allergener, og om det passer til din kost. En højere pris er ikke automatisk ensbetydende med et bedre produkt.",
        bullets: [
          "Læs ingrediens- og næringsdeklarationen",
          "Sammenlign indhold pr. portion og pris pr. portion",
          "Kontroller allergener og eventuelle sødestoffer",
          "Læs butikkens leverings- og returvilkår",
        ],
      },
      {
        heading: "Vigtig information om kosttilskud",
        body:
          "Et pulver er ikke en erstatning for en varieret kost. Har du særlige ernæringsbehov, er gravid, ammer eller tager medicin, bør du tale med en sundhedsfaglig person, før du begynder på et nyt kosttilskud. TilbudJagt yder ikke personlig ernæringsrådgivning.",
      },
    ],
    faq: [
      {
        question: "Hvilke ingredienser indeholder AMPMshop-pulveret?",
        answer:
          "Butikken beskriver produktet som et plantebaseret all-in-one pulver med ærte- og risprotein, vitaminer, mineraler og greens. Læs den aktuelle ingrediensliste hos butikken, da opskriften kan ændre sig.",
      },
      {
        question: "Kan jeg bruge pulveret som erstatning for et måltid?",
        answer:
          "Det afhænger af produktets sammensætning og dit behov. Læs butikkens anbefalinger, og søg sundhedsfaglig rådgivning, hvis du vil erstatte hele måltider.",
      },
      {
        question: "Hvor køber jeg AMPMshop.dk?",
        answer:
          "Brug linket på denne side for at gå videre til butikken. Pris, lager og levering vises af AMPMshop.dk selv.",
      },
    ],
    related: [
      { label: "Matas", href: "/butikker/matas" },
      { label: "Sephora", href: "/butikker/sephora" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  trendysun: {
    title: "Trendysun solbriller og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se butiksinfo om Trendysun, klassiske solbriller i metal og acetat samt smartsolbriller med Bluetooth og højtaler, og læs hvad du bør overveje.",
    intro:
      "Trendysun er en dansk butik med solbriller i metal og acetat samt smartsolbriller med Bluetooth og højtaler. Sortimentet kombinerer klassiske designs med mere teknologiske modeller. Her samler vi den praktiske butiksinfo, så du lettere kan vælge den type solbriller, der passer til dit brug.",
    sections: [
      {
        heading: "Hvad finder du hos Trendysun?",
        body:
          "Butikken henvender sig til kunder, der både vil beskytte øjnene og have et stilrent accessory. Udvalget kan variere, så tjek altid model, farve, størrelse og linsetype hos butikken.",
        bullets: [
          "Klassiske solbriller i metal",
          "Solbriller i acetat",
          "Smartsolbriller med Bluetooth og højtaler",
          "Forskellige stel- og linseformer",
        ],
      },
      {
        heading: "Sådan vælger du solbriller",
        body:
          "Kontroller, at brillen sidder godt og ikke trykker på næse eller tindinger. Læs om linsernes UV-beskyttelse, og vælg en model, der passer til dit ansigt og din brug. Til sport og aktiv ferie kan et mere stabilt stel være vigtigere end et meget let design.",
      },
      {
        heading: "Sådan vurderer du smartsolbriller",
        body:
          "Smartsolbriller med Bluetooth og højtaler kan være praktiske til musik og opkald, men batteritid, pasform og lydkvalitet varierer. Læs butikkens produktbeskrivelse og betjeningsvejledning, og overvej, om du har brug for funktionerne i hverdagen.",
      },
    ],
    faq: [
      {
        question: "Sælger Trendysun både klassiske og smarte solbriller?",
        answer:
          "Ja. Butikken beskriver et sortiment med klassiske solbriller i metal og acetat samt smartsolbriller med Bluetooth og højtaler. Se det aktuelle udvalg hos butikken.",
      },
      {
        question: "Hvordan vælger jeg den rigtige størrelse?",
        answer:
          "Sammenlign målene på stellet med dine nuværende solbriller, og læs butikkens størrelsesinformation. Pasform er individuelt, så kontakt butikken, hvis du er i tvivl.",
      },
      {
        question: "Kan jeg se priser på Trendysun her?",
        answer:
          "Vi viser kun priser, når de kommer fra et godkendt partnerfeed. Ellers skal du kontrollere den aktuelle pris og lagerstatus direkte hos Trendysun.",
      },
    ],
    related: [
      { label: "Global Urban Jewelry", href: "/butikker/global-urban-jewelry" },
      { label: "House Lab", href: "/butikker/house-lab" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  copenhagenpure: {
    title: "CopenhagenPure luftrensere og filtre 2026 | TilbudJagt.dk",
    description:
      "Se butiksinfo om CopenhagenPure, luftrensere og HEPA-filtre til hjemmet, og læs hvad du bør overveje om størrelse, støj og filterdrift.",
    intro:
      "CopenhagenPure er en dansk butik med luftrensere og HEPA-filtre til hjemmet. Produkterne henvender sig til kunder, der vil forbedre indeluften og reducere støv og partikler i boligen. Her samler vi den praktiske butiksinfo, du bør kende, før du vælger en luftrenser.",
    sections: [
      {
        heading: "Hvad finder du hos CopenhagenPure?",
        body:
          "Butikken sælger luftrensere i forskellige størrelser og HEPA-filtre til hjemmet. Det konkrete udvalg kan ændre sig, så tjek altid, hvilket rum og hvilken størrelse produktet er beregnet til.",
        bullets: [
          "Luftrensere til forskellige rumstørrelser",
          "HEPA-filtre og reservedele",
          "Produkter til hjemmet og daglig brug",
          "Information om filter og vedligeholdelse",
        ],
      },
      {
        heading: "Sådan vælger du en luftrenser",
        body:
          "Vælg en model, der passer til rummets størrelse og den luftmængde, du vil rense. Sammenlign støjniveau, energiforbrug, filtertype og prisen på nye filtre. Et billigt produkt kan blive dyrere over tid, hvis filtrene skal skiftes ofte.",
        bullets: [
          "Kontroller anbefalet rumstørrelse",
          "Sammenlign støjniveau og energiforbrug",
          "Undersøg filterpris og skiftinterval",
          "Læs garanti og returvilkår",
        ],
      },
      {
        heading: "Sådan bruger du siden",
        body:
          "TilbudJagt viser butiksinfo og et link videre til CopenhagenPure. Vi lover ikke en bestemt luftkvalitet eller sundhedseffekt. Kontroller produktets dokumentation, pris og leveringsvilkår direkte hos butikken.",
      },
    ],
    faq: [
      {
        question: "Hvilke produkter sælger CopenhagenPure?",
        answer:
          "CopenhagenPure sælger luftrensere og HEPA-filtre til hjemmet. Se butikkens aktuelle kategorier for at finde modeller og reservedele.",
      },
      {
        question: "Hvor ofte skal et HEPA-filter skiftes?",
        answer:
          "Det afhænger af filtertype, brug og luftforhold. Følg butikkens og producentens anbefaling, og kontroller filterets tilstand regelmæssigt.",
      },
      {
        question: "Kan en luftrenser erstatte ventilation?",
        answer:
          "En luftrenser er ikke det samme som ventilation. Den kan hjælpe med at filtrere partikler i indeluften, men boligen skal stadig ventileres efter gældende anbefalinger.",
      },
    ],
    related: [
      { label: "Cleanstream", href: "/butikker/cleanstream" },
      { label: "House Lab", href: "/butikker/house-lab" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  dyson: {
    title: "Dyson støvsugere og luftrensere 2026 | TilbudJagt.dk",
    description:
      "Se butiksinfo om Dyson, støvsugere, luftrensere, hårplejeprodukter og andre hjemmeapparater, og læs hvad du bør undersøge før køb.",
    intro:
      "Dyson er et internationalt teknologibrand med støvsugere, luftrensere, hårplejeprodukter og andre hjemmeapparater. Sortimentet vises på dyson.dk. Her samler vi den praktiske butiksinfo, du bør kende, før du vurderer et Dyson-produkt.",
    sections: [
      {
        heading: "Hvad finder du hos Dyson?",
        body:
          "Dyson dækker flere kategorier af hjemmeapparater og teknologiprodukter. Udvalget og de konkrete modeller kan ændre sig, så tjek altid butikkens aktuelle sortiment.",
        bullets: [
          "Forsiden oplyser fri fragt ved køb over 200 kr. (ellers 39 kr.) og levering inden for 3–4 hverdage (set 19. december 2026).",
          "Støvsugere og rengøringsudstyr",
          "Luftrensere",
          "Hårplejeprodukter",
          "Andre hjemmeapparater",
        ],
      },
      {
        heading: "Sådan vurderer du et Dyson-produkt",
        body:
          "Sammenlign den konkrete model, garanti, levering og prisen på tilbehør eller filtre. Kontroller, om produktet passer til dit hjem og dit brug, og læs butikkens beskrivelse af funktioner og vedligeholdelse. En højere pris er ikke alene et bevis på bedre ydeevne.",
      },
      {
        heading: "Sådan bruger du siden",
        body:
          "TilbudJagt viser butiksinfo og et link videre til Dyson. Vi lover ikke en bestemt effekt eller besparelse. Kontroller produktets dokumentation, pris og leveringsvilkår direkte hos butikken.",
      },
    ],
    faq: [
      {
        question: "Hvilke produktkategorier har Dyson?",
        answer:
          "Dyson beskrives som et teknologibrand med støvsugere, luftrensere, hårplejeprodukter og andre hjemmeapparater. Se dyson.dk for det aktuelle sortiment.",
      },
      {
        question: "Hvor køber jeg Dyson-produkter?",
        answer:
          "Brug linket på denne side for at gå videre til butikken. Selve købet, betalingen og leveringen foregår hos Dyson.",
      },
      {
        question: "Får TilbudJagt provision på Dyson-links?",
        answer:
          "Dyson er en godkendt partner i vores oversigt. Hvis du klikker videre og køber, kan TilbudJagt modtage en provision uden ekstra omkostning for dig. Din pris ændres ikke.",
      },
    ],
    shipping: {
      text: "Forsiden oplyser fri fragt ved køb over 200 kr. (ellers 39 kr.) og levering inden for 3–4 hverdage.",
      set: "2026-12-19",
    },
    sources: [
      { label: "dyson.dk – forside", url: "https://www.dyson.dk/", visited: "2026-12-19" },
    ],
    related: [
      { label: "Luftrensere", href: "/tilbud/luftrensere" },
      { label: "Elgiganten", href: "/butikker/elgiganten" },
      { label: "Proshop", href: "/butikker/proshop" },
      { label: "Alle butikker", href: "/butikker" },
    ],
  },
  nordgreen: {
    title: "Nordgreen ure og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se butiksinfo om Nordgreen, skandinaviske ure designet i København, minimalistiske ure og tilbehør til mænd og kvinder.",
    intro:
      "Nordgreen er et skandinavisk urmærke med ure designet i København. Sortimentet omfatter minimalistiske ure og tilbehør til mænd og kvinder. Her samler vi den praktiske butiksinfo, du bør kende, før du vælger et ur.",
    sections: [
      {
        heading: "Hvad finder du hos Nordgreen?",
        body:
          "Nordgreen henvender sig til kunder, der ønsker et enkelt, skandinavisk design. Udvalget kan variere, så tjek altid model, størrelse, materiale og rem hos butikken.",
        bullets: [
          "Minimalistiske ure til mænd",
          "Minimalistiske ure til kvinder",
          "Forskellige remme og størrelser",
          "Tilbehør til ure",
        ],
      },
      {
        heading: "Sådan vælger du et ur",
        body:
          "Overvej urkassens størrelse, remmens materiale og den stil, du vil bruge uret til. Kontroller målene mod dit håndled, og læs butikkens beskrivelse af vandtæthed, garanti og service. Et ur, der passer til hverdagen, er ofte mere anvendeligt end et meget specialiseret design.",
      },
      {
        heading: "Sådan bruger du siden",
        body:
          "TilbudJagt viser butiksinfo og et link videre til Nordgreen. Vi opfinder ikke priser eller materialeoplysninger. Kontroller altid den aktuelle pris, levering og returvilkår direkte hos butikken.",
      },
    ],
    faq: [
      {
        question: "Hvor er Nordgreen-urene designet?",
        answer:
          "Nordgreen beskriver sine ure som skandinaviske ure designet i København. Se butikkens produktbeskrivelse for oplysninger om det enkelte ur.",
      },
      {
        question: "Hvordan vælger jeg den rigtige urstørrelse?",
        answer:
          "Sammenlign urkassens mål med dit håndled og med et ur, du allerede bruger. Læs butikkens størrelsesinformation, og kontakt butikken hvis du er i tvivl.",
      },
      {
        question: "Kan jeg se priser på Nordgreen her?",
        answer:
          "Vi viser kun priser, når de kommer fra et godkendt partnerfeed. Ellers skal du kontrollere den aktuelle pris og lagerstatus direkte hos Nordgreen.",
      },
    ],
    related: [
      { label: "Global Urban Jewelry", href: "/butikker/global-urban-jewelry" },
      { label: "Trendysun", href: "/butikker/trendysun" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
  topsko: {
    title: "Topsko.dk sko og butiksinfo 2026 | TilbudJagt.dk",
    description:
      "Se butiksinfo om Topsko.dk, sko til kvinder, mænd og børn, herunder sneakers, støvler og hverdagssko, og læs hvad du bør overveje før køb.",
    intro:
      "Topsko.dk er en dansk webshop med sko til kvinder, mænd og børn, herunder sneakers, støvler og hverdagssko. Her samler vi den praktiske butiksinfo, du bør kende, før du køber sko online.",
    sections: [
      {
        heading: "Hvad finder du hos Topsko.dk?",
        body:
          "Butikken henvender sig til hele familien og dækker flere typer sko til hverdag og fritid. Det konkrete udvalg kan ændre sig, så tjek altid størrelse, farve og lagerstatus hos butikken.",
        bullets: [
          "Butikken oplyser 14 dages fortrydelsesret og skriver, at du selv betaler returfragten (set 19. december 2026).",
          "Sneakers og hverdagssko",
          "Støvler",
          "Sko til kvinder og mænd",
          "Børnesko",
        ],
      },
      {
        heading: "Sådan vælger du sko online",
        body:
          "Mål din fod, og sammenlign med butikkens størrelsesguide. Overvej, om skoen skal bruges til hverdag, arbejde eller fritid, og læs beskrivelsen af pasform og materiale. Kontroller returvilkårene, hvis størrelsen ikke passer.",
        bullets: [
          "Mål foden og læs størrelsesguiden",
          "Sammenlign pasform og materiale",
          "Kontroller lager og leveringstid",
          "Læs retur- og byttevilkår",
        ],
      },
      {
        heading: "Sådan bruger du siden",
        body:
          "TilbudJagt viser butiksinfo og et link videre til Topsko.dk. Vi viser ikke aktuelle priser fra butikken, medmindre de kommer fra et godkendt partnerfeed. Kontroller derfor altid pris og lager direkte hos Topsko.dk.",
      },
    ],
    faq: [
      {
        question: "Hvilke typer sko sælger Topsko.dk?",
        answer:
          "Topsko.dk beskrives som en dansk webshop med sko til kvinder, mænd og børn, herunder sneakers, støvler og hverdagssko. Se butikkens aktuelle kategorier.",
      },
      {
        question: "Hvordan finder jeg den rigtige størrelse?",
        answer:
          "Mål din fod og sammenlign med butikkens størrelsesguide. Kontakt butikken, hvis du er i tvivl mellem to størrelser.",
      },
      {
        question: "Kan jeg returnere sko, hvis de ikke passer?",
        answer:
          "Det afhænger af butikkens returvilkår. Læs dem på Topsko.dk før køb, og gem emballage og dokumentation, hvis du vil returnere.",
      },
    ],
    shipping: {
      text: "Butikken oplyser 14 dages fortrydelsesret og skriver, at du selv betaler returfragten.",
      set: "2026-12-19",
    },
    sources: [
      { label: "topsko.dk – forside", url: "https://www.topsko.dk/", visited: "2026-12-19" },
    ],
    related: [
      { label: "Boozt", href: "/butikker/boozt" },
      { label: "Global Urban Jewelry", href: "/butikker/global-urban-jewelry" },
      { label: "Alle butikker", href: "/butikker" },
      { label: "Guides", href: "/guides" },
    ],
  },
};

/**
 * Pages reviewed for this batch (content/store-pages.json). They follow the
 * same shape, so scripts/store-pages-gate.mjs can read them without the
 * TypeScript file and the renderer treats them identically.
 */
const REVIEWED_PAGES = storePages as unknown as (StoreSeoContent & {
  slug: string;
  feedCategories?: string[];
})[];
const MERGED: Record<string, StoreSeoContent> = { ...CONTENT };
for (const page of REVIEWED_PAGES) {
  const { slug, feedCategories: _feedCategories, ...content } = page;
  MERGED[slug] = content;
}

export function getStoreSeoContent(slug: string): StoreSeoContent | undefined {
  return MERGED[slug];
}
