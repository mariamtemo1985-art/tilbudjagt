import { NEW_GUIDES } from "@/lib/guides-new";

export type GuideLink = { label: string; href: string };
export type GuideFaq = { question: string; answer: string };
export type GuideSection = {
  heading: string;
  paragraphs: string[];
  links?: GuideLink[];
};

/** A feed-backed price example. Every row is resolved against the dated
 * price-search index at render time and shows the exact feed-read time. */
export type GuidePricePickDef = { label: string; query: string; maxPrice?: number };
export type GuidePricePicks = {
  caption: string;
  /** 0-based index of the section the table is shown after. */
  afterSection: number;
  picks: GuidePricePickDef[];
};

export type Guide = {
  slug: string;
  kicker: string;
  title: string;
  description: string;
  lead: string;
  updated: string;
  /** ISO-dato (YYYY-MM-DD). Artiklen vises først fra denne dato. */
  publishAt?: string;
  sections: GuideSection[];
  faq?: GuideFaq[];
  /** Slugs for relevant stores shown at the end of the guide. */
  relatedStores?: string[];
  /** Dated, feed-backed price tables (rendered after a given section). */
  pricePicks?: GuidePricePicks[];
};

export const GUIDES: Guide[] = [
  {
    slug: "gennemskue-et-godt-tilbud",
    kicker: "Forbrug",
    title: "Sådan gennemskuer du et godt tilbud",
    description:
      "Fire enkle spørgsmål hjælper dig med at vurdere, om et nedsat prisskilt er en reel besparelse, eller om du betaler for meget.",
    lead:
      "Et nedsat prisskilt er ikke automatisk en besparelse. Med fire spørgsmål kan du hurtigt afgøre, om tilbuddet er reelt.",
    updated: "19. november 2026",
    sections: [
      {
        heading: "1. Hvad har varen kostet tidligere?",
        paragraphs: [
          "Butikker viser ofte en førpris, men den er kun nyttig, hvis den faktisk har været brugt. Tænk over, om du selv har set varen til en lignende pris inden for de seneste uger. Hvis prisen er sat ned fra et niveau, der aldrig rigtigt har været gældende, er besparelsen mindre, end skiltet antyder.",
          "Skriv gerne prisen ned, når du ser en vare, du overvejer at købe senere. Det giver dig et personligt referencepunkt, som er mere retvisende end et kortvarigt kampagneskilt.",
        ],
      },
      {
        heading: "2. Hvad er enhedsprisen?",
        paragraphs: [
          "Pakker med forskellige størrelser kan se ens ud på hylden, men prisen pr. kilo, liter eller styk kan variere meget. Enhedsprisen er den mest retfærdige måde at sammenligne to produkter på, især i dagligvarebutikker.",
          "Vær også opmærksom på mængderabat, der lokker dig til at købe mere, end du kan nå at bruge. En stor pakke er kun en besparelse, hvis indholdet bliver brugt.",
        ],
      },
      {
        heading: "3. Er der betingelser?",
        paragraphs: [
          "Nogle tilbud kræver medlemskab, app, kupon eller køb af et bestemt antal varer. Læs de små linjer, før du tager stilling til prisen. Det er også værd at tjekke, om varen er på lager i den butik, du regner med at besøge.",
          "Online tilbud kan have begrænset lagerbeholdning og ændrede leveringsvilkår. Kontrollér derfor altid den endelige pris ved betaling, inklusive fragt og eventuelle gebyrer.",
        ],
      },
      {
        heading: "4. Har du faktisk brug for varen?",
        paragraphs: [
          "Det mest effektive filter er dit eget behov. Et tilbud, du ikke havde brug for, er aldrig en besparelse – uanset hvor stort et procenterne ser ud. Overvej, hvor ofte du vil bruge varen, og om den erstatter noget, du allerede har.",
          "Hvis du er i tvivl, så vent en dag. Mange impulskøb føles mindre oplagte, når den første begejstring har lagt sig.",
        ],
      },
      {
        heading: "Sådan tjekker du førprisen",
        paragraphs: [
          "En førpris er kun nyttig, hvis den har været gældende i en periode, hvor du selv kunne have købt varen. Tjek butikkens prisskilt, hjemmeside og eventuelle prismatch, og sammenlign med den pris, du husker eller har set tidligere. Hvis førprisen virker urealistisk høj, så regn besparelsen ud fra den pris, varen faktisk blev solgt til.",
          "På elektronik og større forbrugsgoder kan du søge på modelnummeret og se, om andre forhandlere har en tilsvarende pris. Det giver et bedre billede end et enkelt kampagneskilt, fordi du kan sammenligne samme vare på tværs af butikker.",
        ],
      },
      {
        heading: "Regn den reelle besparelse ud",
        paragraphs: [
          "Skriv den gamle pris, den nye pris og eventuelle ekstra omkostninger ned. Læg fragt, installation, abonnement eller gebyrer til, hvis de er nødvendige for at bruge tilbuddet. Først derefter kan du se, hvor meget du faktisk sparer i forhold til en almindelig handel.",
          "Hvis tilbuddet kræver, at du køber flere varer for at få rabatten, så regn på hele indkøbet. En rabat på den tredje vare er ikke en besparelse, hvis du ikke havde brug for de to første. På den måde undgår du at sammenligne en rabatprocent med din reelle udgift.",
        ],
      },
      {
        heading: "Lav en personlig købsregel",
        paragraphs: [
          "Beslut på forhånd, hvilke varekategorier du må købe på tilbud, og hvilke der skal vente. For dagligvarer kan det være en fast liste, og for elektronik kan det være et krav om, at den gamle vare er slidt op. Reglen gør det lettere at sige nej, når et skilt skaber lyst til at købe.",
          "En anden nyttig regel er at vente et døgn på køb over et vist beløb. Hvis behovet stadig er der dagen efter, og prisen stadig er god, kan du købe med bedre ro. Hvis ikke, har du sparet både penge og plads.",
        ],
      },
    ],
    faq: [
      {
        question: "Hvordan ved jeg, om førprisen er reel?",
        answer:
          "Sammenlign med den pris, varen har haft hos flere forhandlere, og se på en længere periode end kampagnen. Hvis førprisen kun har været gældende kort tid, er det sværere at vurdere besparelsen.",
      },
      {
        question: "Skal jeg altid købe, når rabatten er stor?",
        answer:
          "Nej. En stor rabat på en vare, du ikke har brug for, er stadig en udgift. Vurder behov, kvalitet og den samlede pris, før du beslutter dig.",
      },
      {
        question: "Hvad gør jeg, hvis prisen ved kassen er højere end skiltet?",
        answer:
          "Spørg personalet, før du betaler, og bed om at få prisen kontrolleret. Gem kvitteringen, hvis du allerede har betalt, så du kan dokumentere forskellen.",
      },
    ],
  },
  {
    slug: "sammenlign-dagligvarepriser",
    kicker: "Dagligvarer",
    title: "Sådan sammenligner du dagligvarepriser uden at blive snydt",
    description:
      "Lær at sammenligne kilopriser, spotte mængderabat og planlægge ugens indkøb, så tilbudsaviserne bliver en reel besparelse.",
    lead:
      "Dagligvarer fylder mest i de fleste husholdningers budget. Med en fast metode kan du bruge tilbudsaviserne uden at købe for meget.",
    updated: "19. november 2026",
    sections: [
      {
        heading: "Start med en madplan",
        paragraphs: [
          "Kig i køleskab og fryser, før du åbner tilbudsaviserne. Byg ugens måltider op omkring det, du allerede har, og brug tilbuddene til at fylde hullerne ud. På den måde undgår du at købe varer, der ender med at blive smidt ud.",
          "En enkel madplan behøver ikke være detaljeret. Det er nok at beslutte, hvilke dage der skal være varme retter, og hvad der skal bruges til frokost og mellemmåltider.",
        ],
      },
      {
        heading: "Sammenlign kilopriser, ikke pakningspriser",
        paragraphs: [
          "Butikkernes hylder viser ofte prisen pr. kilo eller liter i lille skrift. Brug den, når du sammenligner mærker og størrelser. To pakker kan koste næsten det samme, men indeholde meget forskellige mængder.",
          "Ved frugt og grønt kan udbyttet variere. En billig pose gulerødder med dårlig kvalitet kan ende med at være dyrere end en lidt dyrere pose, hvor mere af indholdet kan bruges.",
        ],
      },
      {
        heading: "Pas på mængderabat",
        paragraphs: [
          "3-for-2 og lignende tilbud er kun gode, hvis varen har lang holdbarhed eller kan fryses. Tjek holdbarhedsdatoen, før du tager den store pakke med. Konserves, tørvarer og frysevarer er ofte sikre køb, mens friske mejeriprodukter kræver mere planlægning.",
        ],
      },
      {
        heading: "Handl med en liste",
        paragraphs: [
          "En fast indkøbsliste mindsker impulskøb markant. Skriv listen ud fra madplanen, og hold dig til den. Hvis du handler ind efter arbejde, når du er sulten, er risikoen for ekstra køb størst.",
          "Det kan også betale sig at vælge én butik til de faste basisvarer og kun tage de ekstra ture til andre butikker, når besparelsen tydeligt opvejer transporttiden.",
        ],
      },
      {
        heading: "Før en enkel prisbog",
        paragraphs: [
          "Skriv ned, hvad du oftest køber, og hvad det koster i den butik, du bruger mest. En notesbog eller et regneark er nok. Når du ser et tilbud, kan du hurtigt vurdere, om prisen er lavere end din normale pris, i stedet for at gætte ud fra skiltet.",
          "Opdatér listen med få måneders mellemrum, fordi priser og pakningsstørrelser ændrer sig. Hvis en vare skifter størrelse, så notér enhedsprisen i stedet for pakkeprisen, ellers bliver sammenligningen misvisende.",
        ],
      },
      {
        heading: "Brug sæsonen i stedet for at købe alt på tilbud",
        paragraphs: [
          "Frugt og grøntsager er ofte billigst, når de er i sæson. Det samme gælder visse kød- og mejeriprodukter omkring helligdage. Hvis du planlægger efter sæsonen, kan du købe bedre råvarer til en lavere pris uden at jagte et bestemt tilbud.",
          "Sæsonvarer kan også fryses eller syltes, hvis du har plads og overskud. Men det er kun en besparelse, hvis du faktisk får brugt det, du gemmer. Overvej derfor, hvor meget din husstand realistisk spiser.",
        ],
      },
      {
        heading: "Sammenlign butikkernes egne mærker",
        paragraphs: [
          "Butikkernes egne mærker kan være billigere end de kendte mærker, men kvaliteten varierer. Prøv en lille mængde, før du skifter hele indkøbet. Hvis smagen eller kvaliteten ikke passer til din husstand, er besparelsen ikke værd at forfølge.",
          "Læs også varedeklarationen, hvis du sammenligner et billigt mærke med et dyrere. Nogle gange er forskellen i indhold eller mængde større, end pakkerne antyder, og så forsvinder en del af besparelsen.",
        ],
      },
    ],
    faq: [
      {
        question: "Hvordan sammenligner jeg to pakker med forskellig størrelse?",
        answer:
          "Sammenlign prisen pr. kilo, liter eller styk. Butikken viser ofte enhedsprisen på hylden, men du kan også regne den ud ved at dele pakkens pris med indholdets mængde.",
      },
      {
        question: "Er mængderabat altid en god idé?",
        answer:
          "Kun hvis du kan bruge hele mængden, før den bliver dårlig, eller hvis den kan fryses eller opbevares forsvarligt. Ellers kan en mindre pakke være billigere i praksis.",
      },
      {
        question: "Hvor ofte bør jeg sammenligne priser?",
        answer:
          "Det er nok at holde øje med de varer, du køber oftest, og tjekke priserne med få måneders mellemrum. Så opdager du ændringer uden at bruge for meget tid på hver enkelt indkøb.",
      },
    ],
  },
  {
    slug: "elektroniktilbud-tjekliste",
    kicker: "Elektronik",
    title: "Elektroniktilbud: tjek modelnummer, garanti og fragt",
    description:
      "Elektronik har store prisforskelle og hyppige kampagner. En kort tjekliste hjælper dig med at undgå at købe en ældre model til ny pris.",
    lead:
      "Elektronik er et af de områder, hvor tilbud oftest ser bedre ud, end de er. Tjek modelnummer, garanti og samlet pris, før du køber.",
    updated: "31. december 2026",
    publishAt: "2026-11-19",
    sections: [
      {
        heading: "Find det præcise modelnummer",
        paragraphs: [
          "Producenternes navne er ofte ens på tværs af årgange. Skriv modelnummeret ned fra produktets side og søg på det, før du sammenligner priser. Så undgår du at sammenligne en ny model med en ældre udgave, der blot hedder næsten det samme.",
          "Modelnummeret står typisk på emballagen, i produktbeskrivelsen eller på et typeskilt bag på apparatet.",
        ],
      },
      {
        heading: "Sammenlign den samlede pris",
        paragraphs: [
          "Levering, installation og eventuelle gebyrer kan ændre regnestykket. Skriv den samlede pris ned for hver forhandler, inklusive fragt, før du beslutter dig. En billigere vare kan blive dyrere, hvis leveringen koster ekstra.",
          "Ved større hvidevarer bør du også tjekke, om den gamle maskine skal afhentes, og om det koster ekstra.",
        ],
      },
      {
        heading: "Kontrollér garanti og reklamationsret",
        paragraphs: [
          "Når du køber hos en dansk forhandler, gælder dansk reklamationsret. Ved køb fra udenlandske webshops kan reglerne være anderledes, og returprocessen kan være dyrere. Læs vilkårene, før du betaler.",
          "Gem ordrebekræftelse og kvittering, så du kan dokumentere købet, hvis der opstår en fejl.",
        ],
      },
      {
        heading: "Se på drift og energiforbrug",
        paragraphs: [
          "For hvidevarer kan energimærket have større betydning for økonomien end en rabat på få hundrede kroner. Sammenlign årligt energiforbrug, og overvej, hvor længe du regner med at beholde apparatet.",
          "Støjniveau er også værd at tjekke, især hvis maskinen skal stå tæt på køkken eller stue.",
        ],
      },
      {
        heading: "Sammenlign med prishistorik og flere forhandlere",
        paragraphs: [
          "En rabatprocent siger ikke meget, hvis førprisen har været kunstigt høj. Søg på modelnummeret og sammenlign prisen hos flere forhandlere. Hvis varens pris har ligget stabilt, er et kortvarigt nedslag lettere at vurdere end et skilt, der kun viser den højeste førpris.",
          "Husk at sammenligne prisen for den præcise konfiguration. Lagerplads, farve, tilbehør og bundkort kan ændre prisen, selv om produktnavnet ser identisk ud. Skriv derfor hele modelbetegnelsen ned, før du sammenligner.",
        ],
      },
      {
        heading: "Undersøg tilbehør og driftsomkostninger",
        paragraphs: [
          "Nogle elektronikprodukter er billige at købe, men kræver dyrt tilbehør, abonnement eller reservedele. Tjek, om der følger strømforsyning, kabel, filter eller installationssæt med. For printere og kaffemaskiner kan prisen på forbrugsvarer betyde mere end selve maskinens pris.",
          "For produkter med batteri eller elektronik bør du også undersøge, om batteriet kan skiftes, og om der findes service i Danmark. Det er især relevant, hvis du regner med at bruge varen i mange år.",
        ],
      },
      {
        heading: "Tjek returvilkår, før du pakker ud",
        paragraphs: [
          "Læs butikkens returvilkår, før du åbner emballagen. Nogle butikker accepterer kun returnering af ubrugte varer i original emballage, og for nogle produkttyper gælder særlige regler. Hvis du vil teste varen, så gør det på en måde, hvor den stadig kan sælges igen.",
          "Gem emballage, manualer og kvittering, indtil du er sikker på, at varen fungerer efter hensigten. Det gør både en eventuel returnering og en senere reklamation nemmere at håndtere.",
        ],
      },
      {
        heading: "Januarudsalg: hvorfor førprisen kan snyde",
        paragraphs: [
          "Mange elektronikbutikker viser en førpris, som varen har haft kort tid eller i en anden konfiguration. En rabatprocent er kun nyttig, hvis du kender den pris, varen normalt sælges til. Se derfor på prisen uden stregen, og sammenlign den med den samme model hos en anden forhandler.",
          "Se også på modelår. Et tv eller en bærbar fra en tidligere årgang kan have en lavere pris, uden at det er et særligt godt tilbud. Producenterne skifter ofte modeller i starten af året, så januar kan være et tidspunkt, hvor forhandlere tømmer lageret af de ældre modeller.",
          "På TilbudJagt beregner vi besparelsen som (førpris − tilbudspris) ÷ førpris × 100. Det fortæller dig kun, hvor meget prisen er sænket i forhold til den førpris, butikken selv oplyser i sit feed.",
        ],
      },
      {
        heading: "Software, apps og smart-funktioner",
        paragraphs: [
          "Mange produkter afhænger af software, der opdateres efter købet. Før du vælger, så se på producentens produktside: hvor længe opdateringer er lovet, om der kræves en app eller en brugerkonto, og om vigtige funktioner bliver låst bag et abonnement. En lav pris på selve varen kan betyde mindre, hvis en funktion, du regner med at bruge, kræver et løbende tilvalg.",
          "Tjek også, om apparatet passer til dit hjem. Det gælder eksempelvis, om robotstøvsugeren kan komme ind under møbler, om højttaleren virker med den telefon og det system, du allerede bruger, og om der er ledige stikkontakter og plads til kabler. Det er lettere at tage stilling til på forhånd end efter, at pakken er åbnet.",
        ],
      },
      {
        heading: "Hvis varen går i stykker: dokumentér fra første dag",
        paragraphs: [
          "Notér serienummeret, og gem ordrebekræftelse og emballage, til du er sikker på, at varen fungerer. Hvis der senere opstår en fejl, skal du kontakte sælgeren inden for rimelig tid. Som forbruger betragtes en reklamation normalt som afgivet i tide, hvis den gives senest to måneder efter, at du opdagede fejlen.",
          "Tag billeder eller en kort video, der viser fejlen, og beskriv hvornår den opstod. Skriv kort til butikken, og nævn ordrenummeret. En skriftlig reklamation er nemmere at følge op på end en telefonisk samtale, og den giver dig et tidspunkt at henvise til, hvis sagen trækker ud.",
        ],
      },
      {
        heading: "Før du betaler: en kort tjekliste",
        paragraphs: [
          "Skriv modelnummeret og konfigurationen ned. Tjek, om der er kabel, fjernbetjening, filter eller batteri med, og om montering eller afhentning af den gamle vare koster ekstra. Sammenlign den samlede pris inklusive levering.",
          "Læs energimærke, støjniveau og mål. Mål den plads, apparatet skal stå på, og tjek, om døren kan åbnes frit. Ved større hvidevarer er det ofte plads og installation, der giver de største problemer bagefter.",
          "Læs til sidst returvilkår og garanti, og gem en kopi af ordrebekræftelsen. Hvis et af punkterne ikke er oplyst, så spørg butikken skriftligt, før du køber.",
        ],
      },
    ],
    faq: [
      {
        question: "Hvad skal jeg tjekke, før jeg køber et elektroniktilbud?",
        answer:
          "Tjek det præcise modelnummer, den samlede pris inklusive fragt og installation, returvilkår, garanti og eventuelle krav til tilbehør. Sammenlign også prisen hos flere forhandlere, så du ikke betaler for en kortvarig rabat på en ældre model.",
      },
      {
        question: "Er en rabat på et elektronikprodukt altid en god pris?",
        answer:
          "Nej. Rabatten kan være regnet ud fra en førpris, der ikke har været gældende længe. Vurder den faktiske pris, modelårgangen og de samlede omkostninger i stedet for at se på rabatprocenten alene.",
      },
      {
        question: "Er januarudsalg et godt tidspunkt at købe elektronik?",
        answer:
          "Det kan være. Januar er ofte, når forhandlere sælger rester af sidste års modeller. Sammenlign modelår, konfiguration og pris uden stregen, så du ved, om det er en nyere model til en fair pris eller en ældre model med en kortvarig rabat.",
      },
      {
        question: "Hvordan beregnes en elektronikrabat på TilbudJagt?",
        answer:
          "Vi regner rabatten som (førpris − tilbudspris) ÷ førpris × 100, rundet til nærmeste hele procent. Førprisen er butikkens egen førpris i partnerfeedet, og prisen i butikkens kurv er altid den gældende.",
      },
      {
        question: "Hvilke regler gælder, når jeg køber elektronik fra udlandet?",
        answer:
          "Reglerne kan være anderledes, når sælgeren ligger uden for Danmark. Læs leverings- og returvilkårene, og vær opmærksom på eventuel import, fragt og hvem der håndterer garantien. Danske forbrugerregler gælder ikke nødvendigvis på samme måde.",
      },
      {
        question: "Skal jeg gemme emballagen til et elektronikprodukt?",
        answer:
          "Gem den, til du er sikker på, at varen fungerer efter hensigten. Emballagen beskytter ved retur og reklamation og gør det lettere at sende varen sikkert tilbage. Ved fortrydelse kan butikken ikke kræve, at du bruger den originale emballage, men varen skal returneres i væsentligt samme stand og mængde.",
      },
      {
        question: "Gælder reklamationsretten, hvis jeg køber brugt elektronik?",
        answer:
          "Køber du hos en forhandler, kan der gælde andre vilkår, end når du køber nyt. Kontrollér, om forhandleren kalder sig selv erhvervsdrivende og sælger med henblik på handel, og læs vilkårene før købet. Køber du derimod brugt af en privatperson, gælder forbrugerreglerne om reklamationsret som udgangspunkt ikke.",
      },
    ],
  },
  {
    slug: "affiliate-links-forklaret",
    kicker: "Om TilbudJagt",
    title: "Affiliate-links forklaret: sådan tjener TilbudJagt penge",
    description:
      "Hvad er et affiliate-link, hvordan fungerer det, og hvad betyder det for din pris? Få en enkel forklaring på, hvordan TilbudJagt finansieres.",
    lead:
      "Nogle af linkene på TilbudJagt er affiliate-links. Her forklarer vi, hvad det betyder – og hvorfor din pris ikke ændrer sig.",
    updated: "19. november 2026",
    sections: [
      {
        heading: "Hvad er et affiliate-link?",
        paragraphs: [
          "Et affiliate-link er et link til en butik, som indeholder en sporingskode. Hvis du klikker på linket og køber en vare, kan butikken registrere, at købet kom fra TilbudJagt. Butikken betaler så en lille provision til os.",
          "Provisionen betales af butikken og lægges ikke oveni den pris, du ser hos butikken. Du betaler det samme, som hvis du var gået direkte til butikkens hjemmeside.",
        ],
      },
      {
        heading: "Hvorfor mærker vi linkene?",
        paragraphs: [
          "Danske regler kræver, at reklame og kommercielle links tydeligt fremgår. Derfor mærker vi affiliate-links med «Reklamelink» eller en tilsvarende forklaring, så du altid ved, at vi kan modtage provision.",
          "Links uden provision er mærket som «Direkte link». De fører til butikkens egen hjemmeside uden sporingskode og uden betaling til os.",
        ],
      },
      {
        heading: "Påvirker det vores anbefalinger?",
        paragraphs: [
          "Vi bestræber os på at vise butikker og tilbud, uanset om der er en partneraftale. En butik kan være med i vores oversigt som direkte link, selv om vi ikke har en aftale med den.",
          "Hvis vi en dag viser betalte placeringer eller sponsorerede kampagner, vil de blive markeret særskilt. Vores mål er, at du kan se forskel på redaktionelt indhold og betalt indhold.",
        ],
      },
      {
        heading: "Hvordan kan du støtte os?",
        paragraphs: [
          "Den nemmeste måde at støtte TilbudJagt på er at bruge vores links, når du alligevel skal handle. Det koster ikke ekstra, og det hjælper os med at holde siden gratis.",
          "Hvis du opdager et link, der ikke fungerer, eller en pris der er forkert, så skriv til os. Det hjælper både dig og andre brugere.",
        ],
      },
      {
        heading: "Sådan fungerer sporingen i praksis",
        paragraphs: [
          "Når du klikker på et affiliate-link, bliver du sendt videre til butikkens side med en kort kode i adressen. Butikken kan bruge koden til at se, at besøget kom fra TilbudJagt. Koden fortæller ikke, hvem du er, og den ændrer ikke den pris, du ser.",
          "Hvis du køber inden for den aftalte periode, registrerer butikken købet og rapporterer en provision tilbage til os. Nogle butikker bruger cookies til at huske linket, mens andre bruger en anden metode. Derfor kan vilkårene variere fra partner til partner.",
        ],
      },
      {
        heading: "Hvordan vi holder redaktionelt og betalt indhold adskilt",
        paragraphs: [
          "En partneraftale betyder ikke, at butikken får en bedre anmeldelse eller en bedre placering. Vi beskriver butikker efter de oplysninger, vi kan kontrollere, og vi kan skrive om en butik, uden at der er en aftale. Om et link giver provision, ændrer ikke de råd, vi giver om pris, levering og retur.",
          "Hvis en butik en dag betaler for en synlig placering eller en særlig kampagne, vil det være markeret som reklame. Du skal kunne se forskellen på redaktionel omtale og betalt indhold, før du klikker.",
        ],
      },
      {
        heading: "Hvad betyder det for dine data?",
        paragraphs: [
          "Et affiliate-link kan sætte en cookie eller registrere et besøg hos butikken. Det er butikkens og partnersystemets behandling af data, ikke en ekstra betaling fra dig. Læs butikkens privatlivspolitik, hvis du vil vide, hvordan den behandler oplysningerne.",
          "Du kan altid gå direkte til butikkens hjemmeside, hvis du ikke ønsker, at et køb skal knyttes til TilbudJagt. Vores guider og butikssider kan bruges på samme måde, uanset om du vælger et direkte link eller et partnerlink.",
        ],
      },
    ],
    faq: [
      {
        question: "Koster det mere at købe gennem et affiliate-link?",
        answer:
          "Nej. Provisionen betales af butikken og lægges ikke oveni din pris. Du betaler samme pris, som hvis du gik direkte til butikkens hjemmeside.",
      },
      {
        question: "Betyder et affiliate-link, at anbefalingen er købt?",
        answer:
          "Nej. Et affiliate-link viser, at vi kan få en provision, hvis du handler. Det betyder ikke, at butikken har købt en positiv omtale eller en bestemt placering.",
      },
      {
        question: "Kan jeg undgå, at mit køb bliver registreret?",
        answer:
          "Du kan gå direkte til butikkens hjemmeside i stedet for at bruge et partnerlink. Så bliver købet ikke knyttet til TilbudJagt. Butikken kan stadig behandle oplysninger efter sin egen privatlivspolitik.",
      },
    ],
  },
  {
    slug: "fortrydelsesret-og-retur",
    kicker: "Forbrug",
    title: "Fortrydelsesret og retur: sådan gør du i Danmark",
    description:
      "Hvornår har du 14 dages fortrydelsesret, hvad er undtaget, og hvem betaler returfragten? En kort guide til returreglerne ved onlinekøb.",
    lead:
      "Når du handler online, har du som udgangspunkt 14 dages fortrydelsesret. Men der er undtagelser, og det er værd at kende dem, før du klikker køb.",
    updated: "31. december 2026",
    publishAt: "2026-11-19",
    sections: [
      {
        heading: "14 dage fra modtagelsen",
        paragraphs: [
          "Ved fjernsalg – for eksempel netbutikker – har du normalt 14 dage til at fortryde købet. Fristen regnes fra den dag, du modtager varen. Du skal give butikken besked inden for fristen og sende varen retur inden for yderligere 14 dage.",
          "Du må gerne prøve varen, som du ville gøre i en fysisk butik. Men den skal returneres i væsentligt samme stand og mængde, som da du modtog den.",
        ],
      },
      {
        heading: "Det er undtaget",
        paragraphs: [
          "Nogle varer kan ikke fortrydes. Det gælder blandt andet varer, der er fremstillet efter dine ønsker, letfordærvelige varer, og forseglede varer, hvor forseglingen er brudt af hygiejniske årsager – for eksempel visse kosmetikprodukter og undertøj.",
          "Digitale produkter kan også være undtaget, hvis du har accepteret at få leveret dem med det samme og har oplyst det til butikken. Læs altid butikkens returvilkår, før du køber.",
        ],
      },
      {
        heading: "Hvem betaler returfragten?",
        paragraphs: [
          "Det er butikken, der skal oplyse, om du selv skal betale for at sende varen retur. Mange butikker oplyser det i deres handelsbetingelser. Hvis det ikke er oplyst, skal butikken betale returfragten.",
          "Ved retur skal du normalt få købsprisen og den oprindelige leveringspris tilbage, når butikken har modtaget varen. Nogle butikker trækker returomkostninger fra, hvis det er aftalt.",
        ],
      },
      {
        heading: "Reklamationsret er noget andet",
        paragraphs: [
          "Reklamationsretten gælder, når varen er defekt eller mangelfuld. I Danmark er den som udgangspunkt 2 år for nye varer. Den gælder også, selv om fortrydelsesfristen er udløbet.",
          "Gem ordrebekræftelse og kvittering. Kontakt butikken så hurtigt som muligt, hvis varen ikke fungerer, som den skal.",
        ],
      },
      {
        heading: "Sådan fortryder du i praksis",
        paragraphs: [
          "Skriv til butikken, før fristen udløber, og gør det tydeligt, at du vil fortryde købet. Gem en kopi af beskeden. Du behøver ikke begrunde fortrydelsen, men du skal kunne identificere ordren og de varer, den gælder.",
          "Pak varen forsvarligt, og send den retur inden for de næste 14 dage. Gem afsendelseskvittering eller sporingsnummer, så du kan dokumentere, at pakken er sendt inden fristen. Hvis butikken har en returportal, kan du bruge den i stedet.",
        ],
      },
      {
        heading: "Hvad får du tilbage?",
        paragraphs: [
          "Når butikken har modtaget varen, skal du som udgangspunkt have købsprisen og den oprindelige standardlevering tilbage. Hvis du valgte en dyrere leveringsform, er det normalt kun den billigste standardleveringspris, der refunderes.",
          "Butikken kan vente med at betale, indtil varen er modtaget, eller indtil du har sendt dokumentation for returneringen. Har du brugt varen mere, end du kunne gøre i en fysisk butik, kan butikken reducere beløbet. Derfor bør du kun prøve varen på en måde, der stadig gør den salgbar.",
        ],
      },
      {
        heading: "Særlige tilfælde: udsalg, gaver og udenlandske butikker",
        paragraphs: [
          "Fortrydelsesretten gælder som udgangspunkt også for varer på udsalg, men ikke for alle varetyper. Hvis du har købt en gave, er det normalt den, der har købt varen, som skal fortryde. Giv derfor køberen besked, hvis gaven skal returneres.",
          "Ved køb fra en udenlandsk webshop kan reglerne være anderledes. Tjek, om butikken oplyser en fortrydelsesret, hvem der betaler returfragten, og hvilket land du skal sende varen til. En billig pris kan blive dyr, hvis returen skal sendes langt væk.",
        ],
      },
      {
        heading: "Julegaver: hvem kan fortryde, og hvor længe?",
        paragraphs: [
          "Har du fået en julegave, der er købt i en netbutik, er det den, der har købt varen, som skal fortryde. Fristen løber stadig fra den dag, hvor varen blev modtaget, og ikke fra den 24. december. Har køberen modtaget gaven tidligt i december, kan de 14 dage derfor være ved at løbe ud omkring nytår.",
          "Tal med den, der har købt gaven, før du tager den i brug. Så er der tid til at skrive til butikken inden fristen, og modtageren skal ikke selv finde ordrenummeret frem. Mange butikker udvider returperioden i julen, men det er frivilligt fra butikkens side og skal stå i deres vilkår.",
        ],
      },
      {
        heading: "Gavekort, byttelapper og udsalg i januar",
        paragraphs: [
          "Et gavekort er ikke en vare, du kan fortryde. Du kan derimod bruge det som betaling, og hvis du køber noget for det, gælder den almindelige fortrydelsesret for de varer, du køber. Tjek udløbsdatoen og eventuelle vilkår på gavekortet, før du gemmer det til næste år.",
          "Butikker, der sælger både i fysiske butikker og online, tilbyder ofte byttelapper, som gør, at modtageren kan bytte i butikken. Det er en service fra butikken og ikke en lovbestemt ret. Fortrydelsesretten er knyttet til købet online og gælder ikke for varer, der er købt i en fysisk butik.",
          "Januarudsalg ændrer ikke din ret til at fortryde. Du kan fortryde en vare, der er købt på udsalg, på samme vilkår som en vare til fuld pris, og du får den pris tilbage, som du faktisk betalte.",
        ],
      },
      {
        heading: "Hvis butikken ikke oplyser om fortrydelsesretten",
        paragraphs: [
          "Sælgeren skal oplyse om fortrydelsesretten, før du køber, og igen i ordrebekræftelsen. Står der intet om den, eller er oplysningerne uklare, forlænges fortrydelsesfristen. Den kan i så fald vare op til 12 måneder efter modtagelsen af varen. Fortryder du efter de almindelige 14 dage i den forlængede frist, skal sælgeren typisk betale returfragten.",
          "Hvis sælgeren først oplyser om fortrydelsesretten efter modtagelsen, løber de 14 dage fra den dag, oplysningen kom. Gem derfor ordrebekræftelsen som den kom, og noter datoen for, hvornår du eventuelt fik et svar. Det gør det lettere at dokumentere, hvornår fristen begyndte.",
        ],
      },
      {
        heading: "Brug den europæiske fortrydelsesformular",
        paragraphs: [
          "Du kan fortryde med en almindelig besked, men EU har en standardfortrydelsesformular, som mange butikker lægger på deres hjemmeside. Formularen er ikke påkrævet, men den indeholder de felter, butikken har brug for: dit navn og adresse, ordrenummeret, og hvornår du modtog varen. Vil du holde det kort, så skriv ordlyden «Jeg fortryder hermed denne aftale», og tilføj de samme oplysninger.",
          "Send beskeden til den adresse, butikken har oplyst til fortrydelser. Det kan være en e-mail, en formular på hjemmesiden eller en adresse i handelsbetingelserne. Gem en kopi af det, du sendte, og noter tidspunktet. Har butikken kun oplyst et telefonnummer, kan du med fordel skrive for at få svaret skriftligt.",
        ],
      },
      {
        heading: "Efter du har sendt pakken",
        paragraphs: [
          "Gem afsendelseskvitteringen, indtil pengene er kommet tilbage på kontoen. Sælgeren skal betale købsprisen tilbage senest 14 dage efter, at beskeden om fortrydelse blev modtaget, men kan vente, indtil varen er modtaget, eller du har sendt dokumentation for, at den er sendt retur. Mange butikker bruger returportaler, hvor du kan følge pakken.",
          "Hvis beløbet ikke kommer, så skriv en kort påmindelse med kopi af fortrydelsen og afsendelsesbeviset. Sker der stadig intet, kan du klage til Forbrugerklagenævnet via forbrug.dk. Det kræver normalt, at du først har reklameret skriftligt til sælgeren.",
        ],
      },
    ],
    faq: [
      {
        question: "Har jeg altid 14 dages fortrydelsesret?",
        answer:
          "Nej. Fortrydelsesretten gælder som udgangspunkt ved fjernsalg, men der er undtagelser for blandt andet letfordærvelige varer, specialfremstillede produkter og forseglede varer, hvor forseglingen er brudt. Læs butikkens vilkår, før du køber.",
      },
      {
        question: "Skal jeg begrunde, hvorfor jeg fortryder?",
        answer:
          "Nej. Du behøver ikke give en begrundelse, men du skal give butikken besked inden for fristen og sende varen retur inden for de næste 14 dage. Gem dokumentation for både beskeden og afsendelsen.",
      },
      {
        question: "Kan jeg fortryde en julegave, hvis fristen snart udløber?",
        answer:
          "Fortrydelsen skal sendes af den, der har købt gaven, og fristen regnes fra modtagelsen – ikke fra jul. Skriv til butikken, før fristen løber ud, og gem en kopi. Butikker kan give længere tid i julen, men det skal stå i deres egne vilkår.",
      },
      {
        question: "Hvad sker der, hvis butikken ikke nævner fortrydelsesretten?",
        answer:
          "Så forlænges fristen, og den kan løbe op til 12 måneder efter modtagelsen. Fortryder du efter de almindelige 14 dage i den forlængede frist, betaler sælgeren normalt returfragten. Gem ordrebekræftelsen og noter, hvornår du eventuelt fik oplysningen efterfølgende.",
      },
      {
        question: "Hvor lang tid går der, før pengene er tilbage?",
        answer:
          "Sælgeren skal tilbagebetale senest 14 dage efter at have modtaget din fortrydelse. Betalingen kan dog afvente, at varen er modtaget, eller at du har sendt dokumentation for, at den er sendt retur. Gem afsendelseskvitteringen, indtil pengene er på kontoen.",
      },
      {
        question: "Gælder fortrydelsesretten også for gavekort?",
        answer:
          "Nej. Et gavekort er betaling og ikke en vare, så du kan ikke fortryde selve gavekortet. Køber du varer for gavekortet, gælder den almindelige fortrydelsesret for dem, som for andre onlinekøb.",
      },
      {
        question: "Hvem betaler returfragten?",
        answer:
          "Det afhænger af, hvad butikken har oplyst i sine vilkår. Hvis det ikke er oplyst, skal butikken som udgangspunkt betale returfragten. Tjek derfor handelsbetingelserne, før du bestiller.",
      },
    ],
  },
  {
    slug: "saadan-bruger-du-en-rabatkode",
    kicker: "Rabatkoder",
    title: "Sådan bruger du en rabatkode: tjek listen før du betaler",
    description:
      "Find officielle rabatkoder, læs betingelserne og undgå at betale for en kode, der ikke virker. En praktisk tjekliste til danske webshops.",
    lead:
      "En rabatkode kan spare dig penge, men kun hvis den er officiel, stadig gyldig og passer til din kurv. Her er rækkefølgen, vi selv bruger.",
    updated: "28. november 2026",
    publishAt: "2026-11-28",
    sections: [
      {
        heading: "1. Start med butikkens egne kanaler",
        paragraphs: [
          "Den mest pålidelige rabatkode findes normalt på butikkens egen hjemmeside, i dens nyhedsbrev eller i dens app. Mange butikker giver også en velkomstrabat, når du tilmelder dig nyhedsbrevet. Det er sjældent nødvendigt at betale for en kode, og du bør være varsom med sider, der kræver betaling eller mange personlige oplysninger, før du kan se koden.",
          "På TilbudJagt samler vi officielle koder fra vores partnerbutikker på siden Rabatkoder. Hvis der ikke er en aktiv kode til den butik, du leder efter, så brug butikkens egne tilbud og sammenlign den samlede pris i stedet for at jagte en kode, der måske er udløbet.",
        ],
        links: [
          { label: "Se alle rabatkoder", href: "/rabatkoder" },
          { label: "POWER", href: "/butikker/power" },
          { label: "Elgiganten", href: "/butikker/elgiganten" },
        ],
      },
      {
        heading: "2. Læs betingelserne, før du kopierer koden",
        paragraphs: [
          "En rabatkode er ikke et frit gavekort. De fleste koder har et minimumskøb, gælder kun for bestemte varegrupper, kræver en ny kundekonto eller kan ikke kombineres med andre tilbud. Nogle koder virker kun én gang pr. kunde, og andre udløber på en bestemt dato.",
          "Regn værdien igennem, hvis koden kræver et medlemskab eller et større køb, end du havde planlagt. En rabat på 100 kroner er ikke en besparelse, hvis du køber varer for 400 kroner, som du ellers ikke havde brugt.",
        ],
      },
      {
        heading: "3. Indtast koden i kurven – før du betaler",
        paragraphs: [
          "Læg varen i kurven, find feltet med rabatkode eller gavekort, og indsæt koden uden ekstra mellemrum. Tryk på knappen, der aktiverer koden, og kontrollér, at rabatten faktisk fremgår som en særskilt linje i ordreoversigten.",
          "Hvis rabatten ikke vises, så gå et skridt tilbage og prøv igen, før du betaler. Tag et skærmbillede af kurven og af ordrebekræftelsen, hvis rabatten er vigtig for din beslutning.",
        ],
      },
      {
        heading: "4. Hvis koden ikke virker",
        paragraphs: [
          "Kontrollér først, om koden er udløbet, om du har nået minimumskøbet, og om varen er omfattet af tilbuddet. Prøv også at indtaste koden i et almindeligt browservindue uden andre udvidelser, hvis feltet ikke reagerer.",
          "Hvis koden stadig ikke virker, så kontakt butikkens kundeservice, før du opretter en ny ordre. Undgå at gennemføre købet to gange, fordi det kan give ekstra arbejde med betaling og returnering.",
        ],
      },
      {
        heading: "5. Gem dokumentationen",
        paragraphs: [
          "Gem ordrebekræftelse, kvittering og et skærmbillede af rabatten, indtil varen er modtaget og kontrolleret. Det gør det lettere at dokumentere, hvad du faktisk betalte, hvis du senere skal returnere varen eller reklamere over en fejl.",
          "Ved retur beregnes tilbagebetalingen normalt ud fra det beløb, du betalte efter rabat. Derfor er det en god vane at gemme både førprisen og den endelige pris.",
        ],
      },
      {
        heading: "6. Brug koden som en del af en større beslutning",
        paragraphs: [
          "En rabatkode er kun én del af regnestykket. Sammenlign den samlede pris inklusive fragt, levering og eventuelle gebyrer, og overvej, om varen faktisk løser et behov, du har. En kode, der får dig til at købe noget unødvendigt, er dyrere end ingen rabat.",
          "Hvis du er i tvivl, så vent et døgn. Mange koder gælder i flere dage, og en kort pause gør det lettere at skelne et reelt behov fra et impulskøb.",
        ],
      },
    ],
    faq: [
      {
        question: "Kan jeg bruge flere rabatkoder på samme ordre?",
        answer:
          "Det afhænger af butikkens betingelser. Mange butikker tillader kun én rabatkode pr. ordre, og nogle koder kan ikke kombineres med udsalg eller medlemspriser. Læs vilkårene, før du betaler.",
      },
      {
        question: "Koster det noget at bruge en rabatkode?",
        answer:
          "Nej. En officiel rabatkode bør være gratis at bruge. Vær varsom med sider, der kræver betaling, abonnement eller følsomme oplysninger, før de viser en kode.",
      },
      {
        question: "Hvorfor virker min rabatkode ikke?",
        answer:
          "Koden kan være udløbet, kræve et minimumskøb, gælde en bestemt varegruppe eller allerede være brugt på din konto. Kontrollér betingelserne og kontakt butikken, hvis du er i tvivl.",
      },
      {
        question: "Får jeg hele beløbet tilbage, hvis jeg returnerer en vare købt med rabat?",
        answer:
          "Du får som udgangspunkt det beløb tilbage, du faktisk betalte efter rabat. Gem ordrebekræftelse og kvittering, så du kan dokumentere den endelige pris.",
      },
    ],
    relatedStores: ["elgiganten", "power", "jysk", "matas", "proshop"],
  },

  ...NEW_GUIDES,
];

export function isGuidePublished(guide: Guide, now = new Date()): boolean {
  if (!guide.publishAt) return true;
  return new Date(`${guide.publishAt}T00:00:00+01:00`).getTime() <= now.getTime();
}

export function getPublishedGuides(now = new Date()): Guide[] {
  return GUIDES.filter((guide) => isGuidePublished(guide, now)).sort((a, b) => new Date(b.publishAt ?? "2026-11-19").getTime() - new Date(a.publishAt ?? "2026-11-19").getTime());
}

export function getGuide(slug: string, now = new Date()): Guide | undefined {
  const guide = GUIDES.find((item) => item.slug === slug);
  return guide && isGuidePublished(guide, now) ? guide : undefined;
}
