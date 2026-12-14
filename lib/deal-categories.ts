import { PRODUCTS, type Product } from "@/lib/products";
import productsMeta from "@/content/products-meta.json";

export type DealCategory = {
  slug: string;
  h1: string;
  title: string;
  description: string;
  lead: string;
  intro: string[];
  tips: { title: string; body: string }[];
  faq: { question: string; answer: string }[];
  productCategories: string[];
  /** Only products whose name matches this pattern belong on the page. */
  relevance?: RegExp;
  excludePattern?: RegExp;
  related: { label: string; href: string }[];
};

export const DEAL_CATEGORIES: DealCategory[] = [
  {
    slug: "mobiltelefoner",
    h1: "Mobiltelefoner",
    title: "Mobiltelefoner – se udvalget | TilbudJagt.dk",
    description:
      "Sammenlign mobiltelefoner fra godkendte partnerbutikker. Se priser på Samsung, OnePlus, realme og andre modeller hos TilbudJagt.dk.",
    lead:
      "Se et begrænset udvalg af mobiltelefoner med pris og direkte link til butikken. Vi viser kun varer, hvor vi har et fungerende link.",
    intro: [
      "Mobiltelefoner udvikler sig hurtigt, og priserne kan variere meget mellem butikker, modeller og lagerstatus. På denne side samler vi de mobiltelefoner, som vi har produktdata på fra vores godkendte partnere, så du kan sammenligne udgangspunktet uden at åbne flere butikker på én gang.",
      "I det aktuelle datasæt findes blandt andet modeller fra Samsung, OnePlus og realme. Udvalget afhænger af butikkernes lager og opdateres sammen med vores produktfeed. Prisen, farven og lagerstatus skal altid bekræftes på butikkens egen produktside, før du køber.",
      "Når du sammenligner telefoner, er det værd at se på mere end kamera og skærmstørrelse. Opdateringsgaranti, batterikapacitet, opladningshastighed og hvor længe producenten lover sikkerhedsopdateringer, kan betyde mere for, hvor længe telefonen føles aktuel. Hvis du bruger telefonen til arbejde, så tjek også, om den understøtter de apps og sikkerhedskrav, din arbejdsplads stiller.",
      "Hvis du overvejer en brugt eller refurbished telefon, så spørg til batteriets sundhed, eventuelle reparationer og garanti. En lavere pris kan være en god handel, men kun hvis telefonen er låst op, har den rigtige lagerplads og kan bruges på dit netværk. Gem annoncen eller produktsiden, så du kan dokumentere, hvad der blev lovet.",
    ],
    tips: [
      {
        title: "Sammenlign mere end prisen",
        body:
          "Se på lagerstatus, garanti, leveringstid og om der følger oplader eller cover med. En lidt højere pris kan være den bedre handel, hvis butikken har bedre vilkår.",
      },
      {
        title: "Tjek modelnummeret",
        body:
          "Samme telefon kan findes i flere versioner med forskellig lagerplads, RAM og farve. Kontroller modelnummeret, så du sammenligner den samme vare.",
      },
      {
        title: "Køb ikke på en falsk førpris",
        body:
          "En høj førpris er ikke i sig selv et bevis på en god besparelse. Sammenlign med flere butikker og vurder, om prisen er rimelig for modellen.",
      },
      {
        title: "Tjek opdateringsgaranti",
        body:
          "En telefon, der får sikkerhedsopdateringer i flere år, kan være billigere i det lange løb end en lidt billigere model, der bliver forældet hurtigt. Se producentens oplysninger om software- og sikkerhedsopdateringer, før du vælger.",
      },
      {
        title: "Regn tilbehør og reparation med",
        body:
          "Skærm, batteri og stik kan blive dyre at reparere. Overvej derfor prisen på et cover, en skærmbeskytter og eventuel forsikring, især hvis telefonen skal bruges af et barn eller i mange år.",
      },
    ],
    faq: [
      {
        question: "Er priserne på siden opdaterede?",
        answer:
          "Vi henter produkter fra godkendte partnerfeeds, men priser og lager kan ændre sig mellem opdateringer. Tjek altid den endelige pris på butikkens produktside.",
      },
      {
        question: "Kan jeg købe telefonen direkte på TilbudJagt.dk?",
        answer:
          "Nej. TilbudJagt.dk er et pris- og butiksoverblik. Når du klikker på et produkt, åbner du butikkens side, hvor selve købet foregår.",
      },
      {
        question: "Hvorfor vises ikke alle mobiltelefoner?",
        answer:
          "Vi viser kun produkter fra butikker, hvor vi har en godkendt partneraftale og et fungerende produktlink. Det betyder, at udvalget er mindre end i en almindelig søgemaskine, men til gengæld er kilden tydelig.",
      },
      {
        question: "Hvor lang tid holder en mobiltelefon?",
        answer:
          "Det afhænger af batteriet, softwareopdateringer og hvordan telefonen bruges. Mange telefoner kan holde i flere år, hvis batteriet skiftes i tide, og producenten stadig leverer sikkerhedsopdateringer. Tjek opdateringsgarantien, før du køber.",
      },
      {
        question: "Er det værd at købe en dyrere mobil?",
        answer:
          "Det afhænger af dine behov. En dyrere model kan give bedre kamera, skærm og opdateringsgaranti, men hvis du mest bruger telefonen til samtaler og beskeder, kan en enklere model være tilstrækkelig. Sammenlign de funktioner, du faktisk vil bruge.",
      },
    ],
    productCategories: ["Mobil"],
    relevance: /mobil|telefon|iphone|galaxy|pixel|oneplus|realme|xiaomi|nokia|sony|smartphone/i,
    related: [
      { label: "Høretelefoner og headsets", href: "/tilbud/headset" },
      { label: "Spil og gaming", href: "/tilbud/spil-og-gaming" },
      { label: "Proshop", href: "/butikker/proshop" },
      { label: "POWER", href: "/butikker/power" },
      { label: "Butiksoversigt", href: "/butikker" },
    ],
  },
  {
    slug: "printere-og-blaek",
    h1: "Blæk, toner og printertilbehør",
    title: "Blæk, toner og printertilbehør | TilbudJagt.dk",
    description:
      "Find blækpatroner, toner, etiketter og printertilbehør fra godkendte partnerbutikker. Sammenlign priser hos TilbudJagt.dk.",
    lead:
      "Find blækpatroner, toner, etiketter og printertilbehør fra butikker, hvor vi har et fungerende link. Se priser og vurder, hvad der passer til din printer.",
    intro: [
      "Printertilbehør er ofte dyrt i forhold til selve printeren, og det kan være svært at gennemskue, om en kompatibel patron passer til din model. På denne side samler vi blæk, toner, etiketter og andet printertilbehør fra vores godkendte partnere, så du kan se priserne samlet.",
      "Vores nuværende feed indeholder især printertilbehør fra Din printer, men udvalget kan ændre sig. Vi viser ikke en patron som et godt tilbud, medmindre den kommer fra et godkendt feed; du skal stadig kontrollere modelnummer og sideantal på butikkens produktside.",
      "Blækpatroner kan tørre ud, hvis printeren står stille i længere tid, og det kan give fejl, selv om patronen er ny. Hvis du kun printer sjældent, kan en patron med mindre kapacitet eller en printer, der er beregnet til lavt forbrug, være mere praktisk end en stor patron, der går til spilde. Opbevar patroner køligt og tørt, og følg producentens anvisning om opbevaringstid.",
      "Hvis du printer meget, kan en tankprinter eller en model med større tonerbeholder give en lavere pris pr. side. Regn prisen på blæk, toner og eventuelle vedligeholdelsesdele med over et år, før du vælger printer. Den billigste printer er ikke nødvendigvis billigst i brug, hvis patronerne er dyre eller svære at skaffe.",
    ],
    tips: [
      {
        title: "Find det rigtige modelnummer",
        body:
          "Søg på printerens modelnummer, ikke kun på mærket. Mange patroner ligner hinanden, men passer kun til bestemte printere.",
      },
      {
        title: "Sammenlign sidepris",
        body:
          "En patron med højere pris kan give flere sider og dermed en lavere pris pr. side. Se på sideantal og om det er original eller kompatibel.",
      },
      {
        title: "Tjek etiketter og papir",
        body:
          "Hvis du bruger printeren til etiketter, skal du kontrollere arkstørrelse, antal pr. ark og om materialet passer til din printer.",
      },
      {
        title: "Undgå udtørrede patroner",
        body:
          "Hvis du printer sjældent, så vælg en patronstørrelse, der passer til dit forbrug, og opbevar den korrekt. Nogle printere bruger blæk til rengøring, når de tændes, så mange små udskrifter kan bruge mere blæk end forventet.",
      },
      {
        title: "Sammenlign pris pr. side",
        body:
          "En dyr patron kan give flere sider og dermed være billigere i brug. Divider patronens pris med det angivne sideantal, og sammenlign med andre patroner til samme printer. Vær opmærksom på, at sideantal ofte er målt ved en standarddækning.",
      },
    ],
    faq: [
      {
        question: "Hvordan finder jeg den rigtige blækpatron?",
        answer:
          "Find printerens præcise modelnummer og sammenlign det med patronens beskrivelse. Ved tvivl skal du kontrollere listen på butikkens produktside, før du køber.",
      },
      {
        question: "Hvad betyder en kompatibel patron?",
        answer:
          "En kompatibel patron er produceret af en anden leverandør end printerproducenten. Den kan være billigere, men kvalitet, garanti og sideantal kan variere, så læs beskrivelsen grundigt.",
      },
      {
        question: "Er priserne opdaterede?",
        answer:
          "Priserne kommer fra partnerfeeds og kan ændre sig. Kontroller altid den endelige pris og lagerstatus på butikkens side.",
      },
      {
        question: "Hvorfor virker en ny blækpatron ikke?",
        answer:
          "Det kan skyldes, at patronen ikke passer til printerens præcise model, at beskyttelsestapen ikke er fjernet, eller at printeren skal genkende patronen. Sluk og tænd printeren, læs manualen, og kontakt butikken eller producenten, hvis fejlen fortsætter.",
      },
      {
        question: "Kan jeg bruge kompatible blækpatroner?",
        answer:
          "Mange printere kan bruge kompatible patroner, men kvalitet, sideantal og garanti kan variere. Kontroller, at patronen er beregnet til din model, og læs anmeldelser og butikkens vilkår. Hvis printeren er ny og under garanti, kan det være sikrest at bruge originalpatroner.",
      },
    ],
    productCategories: ["Printer & blæk"],
    relevance: /blæk|bleek|toner|patron|printer|etikett|papir|ink|foto|photo|laser/i,
    related: [
      { label: "Mobiltelefoner", href: "/tilbud/mobiltelefoner" },
      { label: "Luftrensere", href: "/tilbud/luftrensere" },
      { label: "Proshop", href: "/butikker/proshop" },
      { label: "Gucca.dk", href: "/butikker/gucca" },
      { label: "Butiksoversigt", href: "/butikker" },
    ],
  },
  {
    slug: "luftrensere",
    h1: "Luftrensere og HEPA-filtre",
    title: "Luftrensere og HEPA-filtre | TilbudJagt.dk",
    description:
      "Sammenlign luftrensere og HEPA-filtre fra godkendte partnerbutikker. Se aktuelle priser og find den rette løsning til hjemmet hos TilbudJagt.dk.",
    lead:
      "Se luftrensere og HEPA-filtre fra butikker, hvor vi har et fungerende link. Vurder pris, filtertype og rumstørrelse, før du vælger.",
    intro: [
      "En luftrenser kan være relevant, hvis du vil reducere støv, pollen eller andre partikler indendørs. Men pris, filtertype, støjniveau og rumstørrelse betyder mere end et flot design, og derfor bør du sammenligne flere modeller.",
      "På denne side samler vi luftrensere og filtre fra vores godkendte partnere. Udvalget er begrænset til de butikker, vi har en aftale med, og priserne skal altid bekræftes på butikkens produktside.",
      "En luftrenser kan ikke erstatte almindelig udluftning eller rengøring. Den er et supplement, og effekten afhænger af, om filteret passer til rummet, og om maskinen kører længe nok på en passende indstilling. Hvis du har allergi eller luftvejssygdom, bør du tale med en læge eller fagperson, før du forventer en bestemt helbredseffekt.",
      "Vælg en model, der er dimensioneret til rummets størrelse. Producenter opgiver ofte en anbefalet kvadratmeter og en luftmængde, men tallene kan være målt under forskellige forhold. Sammenlign også filtertype, støjniveau og hvor ofte filteret skal skiftes, så du kender den samlede udgift over tid.",
    ],
    tips: [
      {
        title: "Vælg efter rumstørrelse",
        body:
          "Tjek den anbefalede rumstørrelse og luftmængde. En lille model kan være utilstrækkelig i et stort rum, selv om den er billigere.",
      },
      {
        title: "Regn filterprisen med",
        body:
          "HEPA-filtre skal skiftes med mellemrum. Se prisen på både maskinen og de filtre, du forventer at bruge over tid.",
      },
      {
        title: "Vurder støj og placering",
        body:
          "Hvis luftrenseren skal stå i soveværelset eller stuen, er støjniveauet vigtigt. Læs butikkens oplysninger om lydniveau og størrelse.",
      },
      {
        title: "Mål rummet og tjek luftmængden",
        body:
          "Mål rummets areal og højde, og sammenlign med producentens anbefaling. En model, der er beregnet til et mindre rum, kan køre på højeste trin hele tiden og stadig ikke give den ønskede effekt. Tjek også, om døre og møbler begrænser luftcirkulationen.",
      },
      {
        title: "Regn filtre og strøm med",
        body:
          "Ud over købsprisen skal du betale for filtre og strøm. Se prisen på originale og kompatible filtre, og vurder, hvor ofte de skal skiftes. En billig maskine med dyre filtre kan blive dyrere over et par år end en lidt dyrere model.",
      },
    ],
    faq: [
      {
        question: "Hvad er et HEPA-filter?",
        answer:
          "HEPA står for High Efficiency Particulate Air og bruges om filtre, der kan tilbageholde meget små partikler. Den præcise ydeevne afhænger af filterets specifikationer og maskinen.",
      },
      {
        question: "Hvor ofte skal filteret skiftes?",
        answer:
          "Det afhænger af filtertype, brug og luftkvalitet. Følg producentens anbefaling og butikkens produktinformation; nogle filtre kan støvsuges, andre skal udskiftes.",
      },
      {
        question: "Kan jeg købe filteret samme sted?",
        answer:
          "Ikke nødvendigvis. Kontroller, om filteret er kompatibelt med din model, og om butikken har det på lager.",
      },
      {
        question: "Hjælper en luftrenser mod allergi?",
        answer:
          "En luftrenser med et egnet filter kan reducere visse partikler i luften, men den erstatter ikke rengøring, udluftning og behandling af allergi. Effekten afhænger af filteret, rummets størrelse og maskinens indstilling. Søg lægefaglig rådgivning, hvis du har symptomer.",
      },
      {
        question: "Hvor skal luftrenseren stå?",
        answer:
          "Placér den, så luften kan cirkulere frit omkring den, og undgå at dække ind- og udtag med møbler eller gardiner. Følg producentens anvisning, og hold den væk fra varmekilder og fugt. I et soveværelse kan støjniveauet være vigtigere end den højeste rensningskapacitet.",
      },
    ],
    productCategories: ["Luftrensere, HEPA Max & Aromadiffuser"],
    relevance: /luftrenser|hepa|filter|luftfugter|renser|allergi|aroma|diffuser/i,
    excludePattern: /gavekort|usb|oplader|vibration|massage|modstandsband|elastik/i,
    related: [
      { label: "Høretelefoner og headsets", href: "/tilbud/headset" },
      { label: "Mobiltelefoner", href: "/tilbud/mobiltelefoner" },
      { label: "Dyson", href: "/butikker/dyson" },
      { label: "Proshop", href: "/butikker/proshop" },
      { label: "Butiksoversigt", href: "/butikker" },
    ],
  },
  {
    slug: "headset",
    h1: "Høretelefoner og headsets",
    title: "Høretelefoner og headsets – priser | TilbudJagt.dk",
    description:
      "Find trådløse høretelefoner, earbuds og gaming-headsets fra godkendte partnerbutikker. Sammenlign priser hos TilbudJagt.dk.",
    lead:
      "Find trådløse høretelefoner, earbuds og gaming-headsets fra godkendte partnerbutikker. Sammenlign priser og find den model, der passer til din brug.",
    intro: [
      "Høretelefoner bruges i dag til musik, podcasts, møder og gaming, og kravene er forskellige. Nogle har brug for aktiv støjreduktion, andre prioriterer batteritid, pasform eller en lav forsinkelse til spil.",
      "På denne side samler vi høretelefoner og headsets fra vores godkendte partnere. Vi har filtreret simple tilbehørsdele som ørepuder og etuier fra, så du i højere grad ser de faktiske produkter.",
      "Hvis du bruger høretelefoner mange timer om dagen, er pasform og vægt mindst lige så vigtige som lyden. Over-ear-modeller kan give god lydisolering, men kan også føles varme, mens in-ear-modeller er lettere at have med. Hvis du bruger briller eller høreapparat, så prøv modellen, hvis det er muligt, før du køber.",
      "Til møder og gaming bør du også se på mikrofonens kvalitet, forsinkelse og hvordan headsettet tilsluttes. Bluetooth er praktisk til telefon og computer, men kabling kan give lavere forsinkelse. Nogle modeller har både trådløs og kablet forbindelse, hvilket kan være en fordel, hvis du vil bruge dem til flere enheder.",
    ],
    tips: [
      {
        title: "Vælg efter brug",
        body:
          "Til pendling er støjreduktion og pasform vigtig; til gaming er lav forsinkelse og mikrofon vigtigere; til sport er lette earbuds ofte bedre.",
      },
      {
        title: "Tjek kompatibilitet",
        body:
          "Kontroller Bluetooth-version, understøttede kodeks og om produktet passer til din telefon, computer eller konsol.",
      },
      {
        title: "Sammenlign batteritid",
        body:
          "Batteritiden opgives ofte både for selve enheden og med opladningsetuiet. Se på den samlede brugstid og opladningstiden.",
      },
      {
        title: "Prøv pasformen, før du køber",
        body:
          "Høretelefoner, der sidder dårligt, bliver sjældent brugt, uanset hvor god lyden er. Prøv forskellige ørespidser, og tjek om modellen trykker på briller eller ører. Hvis du køber online, så læs returvilkårene, før du åbner emballagen.",
      },
      {
        title: "Tjek tilslutning og codec",
        body:
          "Kontroller Bluetooth-version, understøttede codecs og om modellen kan parres med flere enheder. Til gaming og video er lav forsinkelse vigtig, og her kan en kablet forbindelse eller en særlig gaming-tilstand være bedre end almindelig Bluetooth.",
      },
    ],
    faq: [
      {
        question: "Hvad betyder ANC?",
        answer:
          "ANC står for Active Noise Cancellation, altså aktiv støjreduktion. Teknologien kan dæmpe vedvarende lyde som motorstøj, men oplevelsen varierer mellem modeller.",
      },
      {
        question: "Kan jeg bruge høretelefonerne til gaming?",
        answer:
          "Det afhænger af model og tilslutning. Til gaming bør du kontrollere forsinkelse, mikrofon og om headsettet kan tilsluttes din konsol eller computer.",
      },
      {
        question: "Hvorfor varierer priserne så meget?",
        answer:
          "Prisen afhænger af mærke, funktioner, alder og butikkens lager. Sammenlign den konkrete model og ikke kun produkttypen.",
      },
      {
        question: "Hvad er forskellen på ANC og passiv støjreduktion?",
        answer:
          "Passiv støjreduktion kommer fra, hvor godt høretelefonerne slutter om øret eller øregangen. ANC bruger mikrofoner og elektronik til at dæmpe vedvarende lyde som motorstøj. ANC kan være mere effektivt, men kræver strøm og kan påvirke lyden eller give et let tryk for nogle brugere.",
      },
      {
        question: "Kan jeg bruge Bluetooth-høretelefoner til gaming?",
        answer:
          "Ja, men forsinkelsen kan være mærkbar, især i konkurrencespil. Hvis headsettet har en gaming-tilstand eller en kablet mulighed, kan det give en bedre oplevelse. Kontroller også, om mikrofonen fungerer, når headsettet er tilsluttet din konsol eller computer.",
      },
    ],
    productCategories: [
      "Hovedtelefonerheadset2",
      "Over Ear Headphones",
      "In Ear Headphones",
      "Headset & Høretelefoner",
    ],
    relevance: /høretelefon|hoereboen|headset|earbud|øresnegl|airpods|buds|hovedtelefon|headphone|højttaler|speaker/i,
    excludePattern: /tips|ørepude|orepude|etui|cover|kabel|adapter/i,
    related: [
      { label: "Mobiltelefoner", href: "/tilbud/mobiltelefoner" },
      { label: "Spil og gaming", href: "/tilbud/spil-og-gaming" },
      { label: "Elgiganten", href: "/butikker/elgiganten" },
      { label: "Proshop", href: "/butikker/proshop" },
      { label: "Butiksoversigt", href: "/butikker" },
    ],
  },
  {
    slug: "spil-og-gaming",
    h1: "Spil og gaming",
    title: "Spil og gaming – se udvalget | TilbudJagt.dk",
    description:
      "Find spil til PlayStation, Nintendo Switch, Xbox og PC fra godkendte partnerbutikker. Se udvalg og priser med dato hos TilbudJagt.dk.",
    lead:
      "Find spil til PlayStation, Nintendo Switch, Xbox og PC fra godkendte partnerbutikker. Se udvalg og priser, før du køber.",
    intro: [
      "Spil findes både som fysiske udgaver, downloadkoder og abonnementer, og prisen kan variere meget gennem året. På denne side samler vi spil fra vores godkendte partnere, så du kan sammenligne udvalget samlet.",
      "Kontroller altid platform, sprog, region og aldersgrænse på butikkens produktside. Et spil, der passer til PlayStation 5, passer ikke nødvendigvis til Nintendo Switch eller Xbox, og en downloadkode kan være bundet til en bestemt butik.",
      "Spilpriser ændrer sig ofte, især omkring udgivelser, ferier og store kampagner. Et spil, der er dyrt ved lanceringen, kan falde hurtigt i pris, mens en ældre titel kan være billig uden at være dårlig. Hvis du ikke skal spille med det samme, kan det være værd at vente og sammenligne igen efter et par uger.",
      "Hvis du køber et spil til et barn, så tjek aldersgrænse, indhold og om spillet kræver en onlinekonto eller et abonnement. Læs også, om der er køb i spillet, og om disse kan slås fra. En fysisk udgave kan være lettere at give videre, mens en downloadkode er praktisk, hvis du vil have spillet med det samme.",
    ],
    tips: [
      {
        title: "Tjek platformen",
        body:
          "Spil er ofte udgivet til flere konsoller, men ikke alle. Kontroller platformen på produktet, før du køber.",
      },
      {
        title: "Se på sprog og region",
        body:
          "En billig udgave kan være på et andet sprog eller beregnet til en anden region. Læs produktbeskrivelsen, hvis dansk eller nordisk udgave er vigtig for dig.",
      },
      {
        title: "Sammenlign fysisk og digitalt",
        body:
          "Et fysisk spil kan sælges videre, mens en downloadkode ofte er billigere og leveres med det samme. Vælg efter dine behov.",
      },
      {
        title: "Tjek aldersgrænse og indhold",
        body:
          "Aldersmærkningen handler om indhold, ikke om sværhedsgrad. Læs beskrivelsen, og se om spillet indeholder vold, skræmmende scener eller køb i spillet. Hvis du køber til et barn, så sammenlign med familiens regler og barnets modenhed.",
      },
      {
        title: "Vent på prisfald ved nye udgivelser",
        body:
          "Et spil behøver ikke at købes på udgivelsesdagen. Hvis du kan vente, så følg prisen over et par uger, og sammenlign forskellige butikker. Nogle udgivelser falder hurtigt i pris, mens populære titler kan holde prisen længere.",
      },
    ],
    faq: [
      {
        question: "Er spillene på dansk?",
        answer:
          "Det afhænger af udgivelsen. Nogle spil har dansk tekst eller tale, andre kun engelsk. Kontroller sprogoplysningerne på butikkens produktside.",
      },
      {
        question: "Kan jeg spille spillet på alle konsoller?",
        answer:
          "Nej. Hvert produkt er beregnet til en bestemt platform eller generation. Kontroller platformen, før du lægger i kurven.",
      },
      {
        question: "Er priserne opdaterede?",
        answer:
          "Vi henter priser fra godkendte partnerfeeds, men de kan ændre sig. Tjek altid den endelige pris og leveringstid hos butikken.",
      },
      {
        question: "Kan jeg sælge et brugt spil?",
        answer:
          "Det afhænger af platform og udgave. Fysiske spil kan ofte sælges videre, mens downloadkoder normalt er bundet til en konto og ikke kan videresælges. Tjek spillets licensvilkår, og gem emballage og kvittering, hvis du vil sælge senere.",
      },
      {
        question: "Hvad betyder region på et spil?",
        answer:
          "Region angiver, hvilket marked spillet er beregnet til, og kan påvirke sprog, onlinefunktioner og om spillet kan bruges på din konsol. En importeret udgave kan være billigere, men bør kun købes, hvis du er sikker på, at den passer til din platform og dine behov.",
      },
    ],
    productCategories: ["Spil"],
    excludePattern: /kabel|strømkabel|oplader|puzzle|brikker|kortspil|brætspil|monopoly|dukke|legetøj/i,
    related: [
      { label: "Høretelefoner og headsets", href: "/tilbud/headset" },
      { label: "Mobiltelefoner", href: "/tilbud/mobiltelefoner" },
      { label: "Proshop", href: "/butikker/proshop" },
      { label: "Gucca.dk", href: "/butikker/gucca" },
      { label: "Butiksoversigt", href: "/butikker" },
    ],
  },
];

export function getDealCategory(slug: string): DealCategory | undefined {
  return DEAL_CATEGORIES.find((category) => category.slug === slug);
}

function baseProductName(name: string): string {
  // Feed titles add the colour after " - " (e.g. "realme 16 Pro – Master Grey").
  // The same model in two colours is one product for a comparison list.
  return name.split(/\s+-\s+/)[0].trim().toLowerCase();
}

function matchingProducts(category: DealCategory): Product[] {
  const seen = new Set<string>();
  return PRODUCTS.filter((product) => {
    if (!category.productCategories.includes(product.category)) return false;
    // Relevance filter: a feed can place unrelated items (gift cards, chargers,
    // massage tools) in a category. They do not belong on a category page.
    if (category.relevance && !category.relevance.test(product.name)) return false;
    if (category.excludePattern?.test(product.name)) return false;
    if (!(product.image && product.url && product.price > 0)) return false;
    const key = baseProductName(product.name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function getCategoryTotal(category: DealCategory): number {
  return matchingProducts(category).length;
}

export function getCategoryProducts(category: DealCategory, limit = 24): Product[] {
  return matchingProducts(category)
    .sort((a, b) => a.price - b.price)
    .slice(0, limit);
}

/**
 * The stores that actually supply the products shown in a category.
 * Used to keep the copy honest: a category with products from one store is
 * not a price comparison across shops.
 */
export function getCategoryStores(category: DealCategory): string[] {
  // Base the store list on the products actually displayed (top 12), not on
  // the whole feed. Otherwise a page can claim a comparison while every
  // visible product comes from one store.
  return [...new Set(getCategoryProducts(category, 12).map((product) => product.store))].sort();
}

/** True when at least one identical model is offered by two or more stores. */
function hasSharedModel(products: Product[]): boolean {
  const storesByModel = new Map<string, Set<string>>();
  for (const product of products) {
    const key = baseProductName(product.name);
    const set = storesByModel.get(key) ?? new Set<string>();
    set.add(product.store);
    storesByModel.set(key, set);
  }
  return [...storesByModel.values()].some((stores) => stores.size >= 2);
}

export type CategoryPresentation = {
  title: string;
  description: string;
  h1: string;
  lead: string;
  intro: string[];
  stores: string[];
  mode: "single" | "multi" | "comparison";
  /** Only true when two or more stores offer the same model. */
  comparison: boolean;
  singleStore: boolean;
};

export function getCategoryPresentation(category: DealCategory): CategoryPresentation {
  const stores = getCategoryStores(category);
  const displayed = getCategoryProducts(category, 12);
  const comparison = stores.length >= 2 && hasSharedModel(displayed);
  if (stores.length === 1) {
    const store = stores[0];
    return {
      title: `${category.h1} fra ${store} | TilbudJagt.dk`,
      description: `Se udvalgte ${category.h1.toLowerCase()} fra ${store} med pris og direkte link til butikken. Udvalget er begrænset til varer med et fungerende link, og priserne kan ændre sig.`,
      h1: `${category.h1} fra ${store}`,
      lead: `Se udvalgte ${category.h1.toLowerCase()} fra ${store} med pris og direkte link til butikken. Udvalget er begrænset til varer, hvor vi har et fungerende link, og priserne kan ændre sig.`,
      intro: [
        `Denne side samler et begrænset udvalg af ${category.h1.toLowerCase()} fra ${store}. Varerne er sorteret efter den laveste pris, vi har data på, og kommer fra butikkens eget produktfeed.`,
        `Prisen på denne side bygger kun på data fra ${store}, ikke på andre butikker. Tjek altid den endelige pris, lagerstatus og levering på butikkens egen produktside, før du køber.`,
      ],
      stores,
      mode: "single",
      comparison: false,
      singleStore: true,
    };
  }
  if (!comparison) {
    return {
      title: `${category.h1} – udvalg fra flere butikker | TilbudJagt.dk`,
      description: `Se udvalgte ${category.h1.toLowerCase()} fra flere butikker. Vi viser varer med et fungerende link, og priserne kan ændre sig.`,
      h1: category.h1,
      lead: `Se et udvalg af ${category.h1.toLowerCase()} fra flere butikker. Varerne er sorteret efter den laveste pris, vi har data på, og hvert link går direkte til butikken.`,
      intro: [
        `Denne side samler et begrænset udvalg af ${category.h1.toLowerCase()} fra ${stores.join(", ")}. Varerne kommer fra butikkernes egne produktfeeds og er sorteret efter den laveste pris, vi har data på.`,
        "De samme modeller er ikke nødvendigvis tilgængelige hos flere af butikkerne, så priserne her dækker ikke nødvendigvis den samme vare i flere butikker. Tjek altid modelnummer, pris, lager og levering på butikkens egen produktside, før du køber.",
      ],
      stores,
      mode: "multi",
      comparison: false,
      singleStore: false,
    };
  }
  return {
    title: category.title,
    description: category.description,
    h1: category.h1,
    lead: category.lead,
    intro: category.intro,
    stores,
    mode: "comparison",
    comparison: true,
    singleStore: false,
  };
}

// Build-time guard: a page must never promise a comparison unless at least
// two stores actually offer the same model. "Current prices" is only allowed
// while the product feed is at most 48 hours old.
const feedAgeHours = (Date.now() - new Date(productsMeta.updatedAt).getTime()) / 36e5;
for (const category of DEAL_CATEGORIES) {
  const presentation = getCategoryPresentation(category);
  const copy = `${presentation.title} ${presentation.description} ${presentation.h1} ${presentation.lead} ${presentation.intro.join(" ")}`;
  if (!presentation.comparison && /sammenlign/i.test(copy)) {
    throw new Error(
      `Category ${category.slug} has no model offered by two stores but promises a comparison. Fix the copy or the product selection.`,
    );
  }
  if (feedAgeHours > 48 && /aktuelle priser/i.test(copy)) {
    throw new Error(
      `Category ${category.slug} uses "aktuelle priser" but the product feed is ${Math.round(feedAgeHours)} hours old. Refresh the feed or remove the claim.`,
    );
  }
}
