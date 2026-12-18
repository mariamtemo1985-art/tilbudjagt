import type { StoreSeoContent } from "@/lib/store-seo-content";

export type StoreDeepContent = {
  sections: StoreSeoContent["sections"];
  faq: StoreSeoContent["faq"];
};

/**
 * Extra editorial content for the twelve stores that remain indexable.
 * The content is deliberately general where we do not have a verified feed:
 * it explains how to evaluate the store and a possible purchase without
 * inventing prices, opening hours, addresses or return rules.
 */
const CONTENT: Record<string, StoreDeepContent> = {
  power: {
    sections: [
      {
        heading: "POWER som fysisk elektronikbutik",
        body:
          "En fysisk POWER-butik kan være nyttig, når du vil se og prøve varen, før du køber. Tv, højttalere, støvsugere og computere kan føles forskellige i virkeligheden, og en demo kan afsløre, om betjeningen passer til dig. Skriv modelnummeret ned, og sammenlign det med webshoppens vare, så du ikke kommer hjem med en anden version. Spørg også til lagerstatus i den konkrete butik, fordi en vare kan være udsolgt lokalt, selv om den vises online.",
      },
      {
        heading: "TV, hvidevarer og installation",
        body:
          "Ved større køb bør du regne hele udgiften med: varen, levering, eventuel installation og bortskaffelse af det gamle produkt. Mål nichen, døren og trappen op til lejligheden, før du vælger et stort tv eller et bredt køleskab. Kontroller energiklasse, garanti og om der følger nødvendige kabler eller tilbehør. Hvis du køber en vaskemaskine eller opvaskemaskine, så læs også om tilslutning og om POWER anbefaler en bestemt type installation.",
      },
      {
        heading: "Pris, garanti og retur hos POWER",
        body:
          "Sammenlign samme modelnummer og ikke kun mærket. To tv med samme størrelse kan have forskellige paneler, tilslutninger og garantier. Tjek, om prisen er en kampagnepris med tidsbegrænsning, og om der er særlige betingelser for returnering af åbnede varer. Gem kvittering og emballage, hvis du vil kunne fortryde eller reklamere. Hvis du er i tvivl om en funktion, så bed butikken bekræfte den skriftligt, før du køber.",
      },
    ],
    faq: [
      {
        question: "Kan jeg se POWERs aktuelle priser på TilbudJagt?",
        answer:
          "Nej. Vi viser først priser, når de kommer fra et godkendt partnerfeed, og POWER er i vores nuværende oversigt et almindeligt butikslink. Åbn derfor POWERs egen side for at se dagens pris, lagerstatus og eventuelle kampagner.",
      },
      {
        question: "Hvordan forbereder jeg et køb i POWER?",
        answer:
          "Noter det præcise modelnummer, mål produktet i forhold til din bolig, og tjek lager i den butik du vil besøge. Spørg også til levering, installation, garanti og retur, så du kender den samlede udgift, før du beslutter dig.",
      },
    ],
  },
  elgiganten: {
    sections: [
      {
        heading: "Elgiganten til store og små elektronikkøb",
        body:
          "Elgiganten dækker et bredt sortiment, og det kan være let at blive fristet af et stort udvalg. Start med at afgrænse behovet: Skal computeren bruges til kontor, studie eller gaming? Skal tv'et hænges op, eller skal det stå på et møbel? Når du kender kravene, er det lettere at sammenligne modeller på processor, hukommelse, skærm, energiforbrug og tilslutninger i stedet for at gå efter den mest fremhævede vare.",
      },
      {
        heading: "Levering, montering og bortskaffelse",
        body:
          "Ved hvidevarer og store tv er levering ofte en større del af købet end selve prisen. Spørg, om leveringen omfatter indbæring, opstilling, tilslutning og fjernelse af den gamle vare, eller om det koster ekstra. Mål opgang, dør og den plads, hvor varen skal stå, før du bestiller. Kontroller også, om du skal være hjemme i et bestemt tidsrum, og om der er særlige krav til vand, afløb eller strøm.",
      },
      {
        heading: "Sådan bruger du Elgigantens butik og webshop",
        body:
          "Elgiganten har både varehuse og webshop, og lageret kan være forskelligt fra sted til sted. Hvis du har set en vare online, så tjek om den kan ses eller afhentes i det nærmeste varehus, før du tager derhen. Spørg også til butikkens åbningstider på helligdage og kampagnedage. Køb, betaling, levering og retur foregår hos Elgiganten; TilbudJagt viser kun butiksinfo og et link videre.",
      },
    ],
    faq: [
      {
        question: "Hvordan finder jeg den samme vare hos Elgiganten og andre butikker?",
        answer:
          "Brug varens modelnummer og den præcise varebetegnelse. Mærke og produkttype er ikke nok, fordi samme serie kan have forskellige versioner med anderledes lagerplads, skærm eller tilbehør. Sammenlign først, når modelnummeret matcher.",
      },
      {
        question: "Er Elgiganten altid billigst?",
        answer:
          "Det kan vi ikke sige. Priser og kampagner ændrer sig, og en butik kan være billig på én vare og dyrere på en anden. Sammenlign samme model, samlet leveringspris og vilkår, før du konkluderer, at et tilbud er godt.",
      },
    ],
  },
  proshop: {
    sections: [
      {
        heading: "Proshop til computerbyggere og kontor",
        body:
          "Proshop er især relevant, hvis du leder efter komponenter, bærbare computere, skærme eller kontorudstyr. Hvis du samler en computer, skal du kontrollere, at bundkort, processor, hukommelse, strømforsyning og kabinet passer sammen. Tjek også, om der følger køler eller kabler med, og om producentens garanti gælder, når delene monteres i et selvbyg. Ved kontorudstyr bør du sammenligne støjniveau, tilslutningsmuligheder og om drivere findes til dit styresystem.",
      },
      {
        heading: "Sådan læser du et Proshop-produktkort",
        body:
          "Et produktkort kan indeholde mange varianter af samme model. Læs betegnelsen, lagerstatus, leveringstid og om varen er ny eller en anden udgave. Kontroller, om billedet viser den faktiske farve, og om der er angivet tilbehør i kassen. Hvis du køber en bærbar, så se på skærmens opløsning, tastaturlayout og vægt, ikke kun på processor og pris. Gem en kopi af produktbeskrivelsen, hvis du senere får brug for at dokumentere, hvad du bestilte.",
      },
      {
        heading: "Før du bestiller hos Proshop",
        body:
          "Sammenlign den samlede pris inklusive fragt og eventuel forsikring. Læs retur- og reklamationsvilkårene, især hvis du køber en dyr computer eller et specialbygget system. Hvis du køber som virksomhed, så tjek, om der kræves CVR, og om fakturaen kan bruges til regnskab. Kontroller også, at strømforsyningen passer til danske stikkontakter, og at eventuelle softwarelicenser er de rigtige.",
      },
    ],
    faq: [
      {
        question: "Kan jeg købe løse computerdele hos Proshop?",
        answer:
          "Ja, Proshop fører blandt andet komponenter og tilbehør. Før du køber, skal du kontrollere sokkel, formfaktor, strømforbrug og kompatibilitet med de øvrige dele. Butikkens produktbeskrivelse og producentens specifikationer er de vigtigste kilder.",
      },
      {
        question: "Hvordan fungerer levering fra Proshop?",
        answer:
          "Leveringstid og fragt afhænger af varen og den valgte leveringsmetode. Se oplysningerne på den konkrete produktside, før du bestiller, og kontakt Proshop, hvis du har brug for levering til en bestemt adresse eller et bestemt tidsrum.",
      },
    ],
  },
  gucca: {
    sections: [
      {
        heading: "Gucca som bredt online stormagasin",
        body:
          "Gucca.dk samler mange produkttyper, og det kan være en fordel, hvis du vil købe film, spil, bøger og elektronik samme sted. Brug søgefeltet med en præcis titel eller et modelnummer, og filtrer på kategori, format og platform. Fordi sortimentet er bredt, bør du læse produktbeskrivelsen ekstra omhyggeligt: En billig vare kan være en anden udgave, et andet sprog eller et andet format end det, du forventer.",
      },
      {
        heading: "Film, serier og spil: udgave og region",
        body:
          "Ved film og serier skal du kontrollere, om det er DVD, Blu-ray eller 4K, hvilken region udgivelsen er beregnet til, og om der er danske undertekster eller tale. Ved spil skal du tjekke platform, aldersgrænse og om der kræves internet eller et abonnement. En limited edition kan indeholde ekstra materiale, men også være dyrere og sværere at returnere. Sammenlign derfor samme udgave, før du vurderer prisen.",
      },
      {
        heading: "Gaver og samleobjekter hos Gucca",
        body:
          "Hvis du køber en gave eller et samleobjekt, så tjek leveringstiden ekstra grundigt, især op til jul og fødselsdage. Spørg, om varen er på lager, og om emballagen er egnet til gave. Ved brugte eller sjældne udgaver bør du læse beskrivelsen af standen og spørge, om der følger manual, æske eller downloadkode. Gem ordrebekræftelsen, så du kan dokumentere købet, hvis noget mangler.",
      },
    ],
    faq: [
      {
        question: "Hvordan finder jeg en bestemt udgave hos Gucca?",
        answer:
          "Søg på titlen sammen med format, platform eller region, for eksempel Blu-ray, 4K eller PlayStation. Åbn derefter produktsiden og kontroller sprog, undertekster, udgave og lager, før du lægger varen i kurven.",
      },
      {
        question: "Er Gucca et godt sted at købe gaver?",
        answer:
          "Gucca har et bredt sortiment, som kan gøre det lettere at finde en gave. Vurder dog leveringstid, emballage og returvilkår for den konkrete vare. Ved tidsbegrænsede gaver bør du bestille i god tid og vælge en leveringsmetode, der passer til datoen.",
      },
    ],
  },
  matas: {
    sections: [
      {
        heading: "Matas til hudpleje og daglig rutine",
        body:
          "Matas fører både kendte brands og egne serier, og det gør det muligt at sammenligne forskellige prisniveauer. Start med din hudtype og de ingredienser, du ved, at din hud tåler. Hvis du har følsom hud, så vælg et enkelt produkt ad gangen og test det forsigtigt, før du bygger en større rutine. Læs også, om produktet er beregnet til ansigt, krop eller begge dele, og om det skal bruges morgen eller aften.",
      },
      {
        heading: "Parfume, makeup og gavekøb",
        body:
          "Ved parfume er det en god idé at prøve duften på huden, fordi den kan udvikle sig forskelligt fra person til person. Ved makeup bør du sammenligne farve, dækkeevne og finish, og spørge, om der findes en mindre størrelse, hvis du er usikker. Hvis du køber en gave, så tjek bytte- og returvilkårene på forhånd, især når produktet er åbnet. Gem kvitteringen, og spørg butikken, hvis du er i tvivl om holdbarhed eller opbevaring.",
      },
      {
        heading: "Matas egne mærker og kendte brands",
        body:
          "Et kendt brand er ikke automatisk bedre end en butiksserie, og en højere pris er ikke i sig selv et bevis på bedre kvalitet. Sammenlign ingrediensliste, mængde, anvendelse og holdbarhed. Hvis du skifter fra et produkt til et andet, så sammenlign styrken af aktive ingredienser, så du ikke overbelaster huden. Ved allergi eller særlige hudtilstande bør du søge faglig rådgivning frem for at stole på markedsføring.",
      },
    ],
    faq: [
      {
        question: "Hvordan vælger jeg hudpleje hos Matas?",
        answer:
          "Tag udgangspunkt i din hudtype, dine behov og de ingredienser, din hud tidligere har reageret godt eller dårligt på. Vælg få produkter ad gangen, læs brugsanvisningen, og test nye produkter forsigtigt. Spørg butikken, hvis du er i tvivl om, hvordan produkterne skal kombineres.",
      },
      {
        question: "Kan jeg bytte makeup hos Matas?",
        answer:
          "Det afhænger af Matas' retur- og hygiejnevilkår for den konkrete vare. Spørg butikken, før du åbner produktet, og gem kvitteringen. Af hygiejniske grunde kan åbnede kosmetikprodukter være undtaget fra almindelig retur.",
      },
    ],
  },
  jysk: {
    sections: [
      {
        heading: "JYSK til soveværelse og opbevaring",
        body:
          "JYSK fører møbler, sengelinned, tekstiler og opbevaring til flere rum. Ved seng og madras er målene særligt vigtige: Kontroller både madrassens mål og den plads, sengen kræver, når den er samlet. Hvis du køber en skab eller reol, så mål højden i forhold til loft og døre, og tjek om den kan skilles ad, hvis den skal flyttes senere. Læs også om materiale og overfladebehandling, hvis møblet skal stå i et fugtigt rum.",
      },
      {
        heading: "Materialer og vedligeholdelse",
        body:
          "Et møbels holdbarhed afhænger af materiale, samling og brug. Træ, spånplade, metal og tekstiler kræver forskellig pleje, og nogle overflader tåler ikke våde klude eller stærke rengøringsmidler. Følg JYSKs plejeanvisning, og brug eventuelle medfølgende beslag korrekt. Hvis du køber tekstiler, så tjek vask, tørring og farveægthed, før du blander dem med andre materialer. Ved udemøbler bør du også kontrollere, om de kan stå ude hele året.",
      },
      {
        heading: "Køb online eller i butik",
        body:
          "JYSK har både fysiske butikker og webshop. Hvis du vil se farve og materiale i virkeligheden, kan en butik være nyttig, men lageret kan variere. Ved onlinekøb bør du tjekke leveringspris, om varen leveres til døren eller til et udleveringssted, og hvordan en eventuel returnering foregår. Hvis du køber et stort møbel, så aftal hjælp til at bære og samle det, medmindre du selv har plads og værktøj.",
      },
      {
        heading: "Sådan planlægger du et større JYSK-køb",
        body:
          "Når du køber flere møbler eller tekstiler på én gang, så lav en liste med mål og prioriteter, før du bestiller. Tjek, om farverne passer sammen i dagslys, og om leveringstiden matcher den dag, du skal bruge møblerne. Hvis du skal samle flere ting, så læg beslag og dele i poser med mærker, og følg vejledningen trin for trin. Gem kvittering og pakkeseddel, til du er sikker på, at alt er komplet og passer.",
      },
    ],
    faq: [
      {
        question: "Hvordan måler jeg til et JYSK-møbel?",
        answer:
          "Mål rummet, døren og den plads, hvor møblet skal stå. Sammenlign med møblets mål, både samlet og i emballage, og tjek om der skal være plads til at åbne låger eller skuffer. Ved senge og madrasser skal du også kontrollere, at størrelserne passer sammen.",
      },
      {
        question: "Kan jeg samle JYSK-møbler selv?",
        answer:
          "Mange JYSK-møbler leveres med samlevejledning og beslag, men det afhænger af det konkrete produkt. Læs vejledningen, og kontroller om der kræves værktøj eller to personer. Hvis du er i tvivl, så spørg butikken, før du køber.",
      },
    ],
  },
  netto: {
    sections: [
      {
        heading: "Netto til ugens indkøb",
        body:
          "Netto er en discountkæde med et forholdsvis enkelt sortiment og skiftende tilbud. Planlæg ugens måltider, før du går i butikken, og skriv ned, hvad du allerede har. Sammenlign enhedsprisen, ikke kun den samlede pris, især ved flerpakker og større poser. Vær opmærksom på, at en vare kan være erstattet af en anden størrelse eller et andet mærke, og at lageret kan variere fra butik til butik.",
      },
      {
        heading: "Tilbudsavis og lokale forskelle",
        body:
          "Nettos tilbudsavis viser de aktuelle kampagner og deres gyldighedsperiode. Læs betingelserne, fordi nogle tilbud kun gælder i en bestemt periode, i en bestemt butik eller ved køb af et bestemt antal. Hvis du planlægger at købe et større parti, så ring eller tjek butikkens lager, før du tager af sted. Gem tilbudsavisen eller tag et skærmbillede, hvis du vil kunne sammenligne prisen senere.",
      },
      {
        heading: "Sådan sammenligner du Netto med andre supermarkeder",
        body:
          "Sammenlign samme vare, mængde og kvalitet. En lav pris på en lille pakke kan være dyrere pr. kilo end en større pakke i en anden butik. Se også på holdbarhed, oprindelse og om varen kan fryses, hvis du ikke bruger den med det samme. Hvis du handler for en hel uge, kan det være værd at sammenligne et par basisvarer og planlægge efter det, frem for at købe efter de mest synlige tilbud.",
      },
      {
        heading: "Sådan undgår du madspild efter et tilbud",
        body:
          "Et godt tilbud bliver hurtigt dyrt, hvis maden ender i skraldespanden. Køb kun store mængder, hvis du kan fryse, sylte eller bruge varen inden for holdbarhedsfristen. Del større pakker op i portioner, og mærk dem med dato, før du lægger dem i fryseren. Planlæg også et par enkle måltider til de dage, hvor du ikke har tid til at lave mad, så du ikke køber takeaway oveni.",
      },
    ],
    faq: [
      {
        question: "Hvordan læser jeg Nettos tilbudsavis?",
        answer:
          "Se først gyldighedsperioden og derefter varens størrelse, enhedspris og eventuelle betingelser. Nogle tilbud gælder kun i en begrænset periode eller i udvalgte butikker. Tjek derfor, om tilbuddet passer til din lokale Netto, før du tager af sted.",
      },
      {
        question: "Er Nettos tilbud de samme i alle butikker?",
        answer:
          "Ikke nødvendigvis. Udvalg og lager kan variere mellem butikker, og lokale forhold kan påvirke, hvad der er tilgængeligt. Brug tilbudsavisen som udgangspunkt, men bekræft gerne den konkrete vare i din lokale butik.",
      },
    ],
  },
  boozt: {
    sections: [
      {
        heading: "Boozt til tøj og sko",
        body:
          "Boozt samler mode, sko og accessories fra mange brands, og størrelser kan variere mellem mærkerne. Brug størrelsesguiden på den konkrete produktside, og sammenlign med dine egne mål frem for at gå ud fra din sædvanlige størrelse. Læs også om materiale, pasform og pleje, især hvis du køber noget, der skal sidde tæt eller bruges ofte. Hvis du er i tvivl mellem to størrelser, kan det være bedre at vælge den, der giver plads til bevægelse.",
      },
      {
        heading: "Sådan vurderer du et mode-tilbud",
        body:
          "Et godt tilbud er ikke kun en lav pris. Regn fragt og eventuel retur med, og vurder om tøjet passer til din garderobe og dit behov. Se på syninger, materiale og om varen kræver særlig pleje. Hvis du køber noget til en bestemt begivenhed, så tjek leveringstiden og returneringsfristen, før du bestiller. En vare, der skal returneres, kan blive dyrere end en lidt dyrere vare, der passer med det samme.",
      },
      {
        heading: "Boozt og bæredygtighed",
        body:
          "Når du vælger tøj online, kan det være nyttigt at se på materialets sammensætning, oprindelse og plejevejledning. Undgå at antage, at et produkt er bæredygtigt, fordi det beskrives som naturligt eller ansvarligt; læs de konkrete oplysninger på produktsiden. Vælg efter holdbarhed og brug, og overvej om varen kan repareres eller genbruges. Det er ofte mere bæredygtigt at købe færre ting, som passer og bruges længe.",
      },
      {
        heading: "Sådan bygger du en enkel garderobe",
        body:
          "Hvis du vil undgå impulskøb, så start med de dele, du bruger oftest: et par gode bukser, en jakke, neutrale overdele og sko, der passer til flere outfits. Vælg farver, der kan kombineres, og tjek materialet, så varen kan holde til vask og brug. Før du køber en ny trendvare, så prøv at kombinere den med mindst tre ting, du allerede har. På den måde bliver et godt tilbud en del af garderoben i stedet for at hænge ubrugt.",
      },
    ],
    faq: [
      {
        question: "Hvordan finder jeg min størrelse hos Boozt?",
        answer:
          "Brug størrelsesguiden på den konkrete produktside og sammenlign med dine egne mål. Størrelser kan variere mellem brands, så læs også produktbeskrivelsen og eventuelle kundeanmeldelser. Hvis du er i tvivl, så vælg en størrelse, der giver plads til bevægelse.",
      },
      {
        question: "Kan jeg returnere varer til Boozt?",
        answer:
          "Det afhænger af Boozts returvilkår og det marked, du handler fra. Læs betingelserne på Boozts egen side, før du bestiller, og gem emballage og dokumentation. Tjek også, om der er særlige regler for sko, accessories eller nedsatte varer.",
      },
    ],
  },
  sephora: {
    sections: [
      {
        heading: "Sephora til makeup og hudpleje",
        body:
          "Sephora fører mange internationale brands, og udvalget kan være overvældende. Start med at definere din hudtype, ønskede finish og hvilke produkter du allerede bruger. Hvis du vælger en foundation, så sammenlign undertone, dækkeevne og holdbarhed, og prøv den i dagslys, hvis butikken har testere. Ved hudpleje bør du læse ingredienslisten og undgå at kombinere for mange stærke aktive ingredienser på én gang.",
      },
      {
        heading: "Parfume og dufte hos Sephora",
        body:
          "Parfume udvikler sig på huden, så en duft, der virker god i flasken, kan føles anderledes efter et par timer. Prøv den på håndleddet, og vent mindst en halv time, før du beslutter dig. Sammenlign koncentration, flaskestørrelse og pris pr. milliliter. Hvis du køber en gave, så tjek om duften findes i en mindre størrelse eller et prøvesæt, så modtageren kan teste den, før den store flaske åbnes.",
      },
      {
        heading: "Sådan sammenligner du Sephora og Matas",
        body:
          "Begge butikker fører skønhedsprodukter, men sortiment, mærker og priser kan være forskellige. Sammenlign samme produkt, størrelse og version, og se også på levering, retur og eventuelle medlemsfordele. Hvis du er usikker på et produkt, så læs ingredienslisten og brug en mindre størrelse først. En højere pris er ikke automatisk et tegn på bedre kvalitet.",
      },
      {
        heading: "Sådan tester du et nyt skønhedsprodukt",
        body:
          "Når du prøver et nyt produkt, så start med en lille mængde og test det på et afgrænset område, hvis det er hudpleje. Vent et døgn og se, om huden reagerer, før du bruger produktet på hele ansigtet. Ved makeup kan en prøve i butikken give en idé om farve og tekstur, men husk at hygiejne og rengøring er vigtig. Hvis du har følsom hud eller kendte allergier, så læs ingredienslisten og søg rådgivning, før du prøver et stærkt aktivt produkt.",
      },
    ],
    faq: [
      {
        question: "Hvordan vælger jeg en foundation hos Sephora?",
        answer:
          "Bestem din undertone og ønskede dækkeevne, og sammenlign flere nuancer tæt på hinanden. Prøv foundationen i dagslys, hvis det er muligt, og vent et par timer for at se, hvordan den udvikler sig på huden. Spørg efter hjælp, hvis du er i tvivl om din undertone.",
      },
      {
        question: "Kan jeg prøve parfume i Sephora?",
        answer:
          "Hvis den fysiske butik har testere, kan du normalt prøve duften på huden. Vær opmærksom på, at duften ændrer sig over tid, og at en test på papir ikke altid svarer til resultatet på huden. Spørg butikken, hvis du ønsker en prøve.",
      },
    ],
  },
  topsko: {
    sections: [
      {
        heading: "Topsko til hverdag, sport og børn",
        body:
          "Topsko.dk fører sko til kvinder, mænd og børn, og behovet er forskelligt alt efter brug. Til hverdag er pasform og sål vigtigere end et sporty design, mens sportssko skal passe til den konkrete aktivitet. Til børn bør du lade deres være plads til at vokse, men ikke så meget at skoen glider. Læs produktbeskrivelsen for at se, om skoen er bred eller smal, og om den anbefales til indendørs eller udendørs brug.",
      },
      {
        heading: "Sådan læser du størrelsesguiden",
        body:
          "Mål foden om aftenen, hvor den er størst, og mål begge fødder, fordi de kan være forskellige. Sammenlign med butikkens størrelsesguide og producentens anbefaling. Husk, at en størrelse kan betyde noget forskelligt fra mærke til mærke. Hvis du er mellem to størrelser, så overvej, om du har brug for ekstra plads til tykke sokker, eller om skoen skal sidde tæt til sport.",
      },
      {
        heading: "Retur og bytte af sko",
        body:
          "Prøv skoene indendørs på et rent underlag, og gem emballagen, indtil du er sikker. Læs butikkens retur- og byttevilkår, før du bestiller, og vær opmærksom på, at brugte eller beskidte sko kan være svære at returnere. Hvis størrelsen ikke passer, så kontakt butikken hurtigt og spørg, om du kan bytte til en anden størrelse eller få pengene tilbage.",
      },
    ],
    faq: [
      {
        question: "Hvordan måler jeg min fod til Topsko?",
        answer:
          "Stil dig på et stykke papir, mål fra hælen til den længste tå, og gentag for begge fødder. Mål gerne om aftenen, hvor foden er størst, og sammenlign med butikkens størrelsesguide. Hvis du er i tvivl, så kontakt butikken, før du bestiller.",
      },
      {
        question: "Hvad gør jeg, hvis skoen ikke passer?",
        answer:
          "Kontakt Topsko.dk hurtigst muligt, og spørg om bytte eller retur inden for butikkens frister. Prøv skoen indendørs, og gem æske og mærker, så varen er i en stand, der kan returneres. Læs de konkrete vilkår på butikkens side.",
      },
    ],
  },
  dyson: {
    sections: [
      {
        heading: "Dyson støvsugere til forskellige hjem",
        body:
          "Dyson laver både trådløse og ledningsbaserede støvsugere, og valget afhænger af bolig, gulvtype og rengøringsvaner. En trådløs model er praktisk til hurtige oprydninger, men batteritid, vægt og ladetid er vigtige. En ledningsbaseret model kan give mere konstant sugekraft, men kræver en stikkontakt. Sammenlign den konkrete model, medfølgende mundstykker og filtertype, før du beslutter dig.",
      },
      {
        heading: "Dyson luftrensere og filtre",
        body:
          "En luftrenser skal passe til rummets størrelse og den type partikler, du vil reducere. Se på den angivne luftmængde, støjniveau og filtertype, og regn prisen på udskiftningsfiltre med over tid. Hvis apparatet skal stå i et soveværelse, er lydniveauet særligt vigtigt. Følg producentens anvisning for placering og vedligeholdelse, og kontroller, om filteret kan rengøres eller skal skiftes.",
      },
      {
        heading: "Hårpleje og andre Dyson-produkter",
        body:
          "Dysons hårplejeprodukter bruger varme og luftstrøm på en måde, der kan passe til forskellige hårtyper. Sammenlign antal tilbehør, vægt og indstillinger, og læs, om produktet er beregnet til dit hår. Ved alle Dyson-produkter bør du kontrollere garanti, reservedele og om tilbehør kan købes separat. En højere pris er ikke alene et bevis på bedre resultat; det afhænger af, om produktet passer til din brug.",
      },
      {
        heading: "Sådan vedligeholder du et Dyson-produkt",
        body:
          "Rengør filtre og mundstykker efter producentens anvisning, og tøm støvbeholderen, før den er helt fuld. Hvis batteriet begynder at holde kortere tid, så tjek, om det kan skiftes, og om der er garanti på batteriet. Opbevar apparatet tørt og ved stuetemperatur, og undgå at blokere luftindtaget. Gem kvittering og servicedokumentation, så du kan dokumentere købet, hvis du får brug for reparation eller reservedele.",
      },
    ],
    faq: [
      {
        question: "Hvordan vælger jeg en Dyson-støvsuger?",
        answer:
          "Tag udgangspunkt i boligens størrelse, gulvtypen og hvor ofte du rengør. Sammenlign batteritid, vægt, sugekraft, medfølgende mundstykker og filter. Hvis du har mange tæpper eller kæledyr, kan et bestemt mundstykke være vigtigere end en lidt højere sugekraft.",
      },
      {
        question: "Hvor ofte skal Dyson-filtre skiftes?",
        answer:
          "Det afhænger af modellen, brugen og hvor støvet hjemmet er. Følg producentens anbefaling i manualen, og rengør eller skift filteret, når apparatet viser det, eller når ydeevnen falder. Kontroller altid den konkrete model, før du køber et nyt filter.",
      },
    ],
  },
  "global-urban-jewelry": {
    sections: [
      {
        heading: "Smykker til hverdag og fest",
        body:
          "Global Urban Jewelry laver smykker i guld- og sølvlook, og mange modeller er beregnet til at kunne bruges sammen. Hvis du vil kombinere flere kæder eller ringe, så sammenlign længde, tykkelse og størrelse, før du køber. Til hverdag kan et let og enkelt smykke være mere praktisk, mens et større statement-smykke passer bedre til særlige anledninger. Vælg efter din stil og det antal timer, smykket skal sidde på.",
      },
      {
        heading: "Sådan passer du dine smykker",
        body:
          "Smykker, der beskrives som vandfaste, kan tåle mere end almindelige smykker, men de skal stadig passes. Undgå unødig kontakt med parfume, creme, solcreme og stærke rengøringsmidler, og tør smykket efter bad, hvis butikken anbefaler det. Opbevar smykkerne separat, så de ikke ridser hinanden, og kontroller lukninger og sten med jævne mellemrum. Hvis et smykke bliver misfarvet, så følg butikkens plejeanvisning, før du bruger et stærkt rengøringsmiddel.",
      },
      {
        heading: "Gaver og størrelsesguide",
        body:
          "Hvis du køber et smykke som gave, så vælg en størrelse eller længde, der passer til modtageren. Til ringe kan du måle en eksisterende ring eller bruge butikkens størrelsesguide. Til halskæder bør du overveje, hvor langt smykket skal hænge, og om det skal kunne bruges sammen med andre kæder. Gem kvittering og gaveæske, og spørg butikken om bytte, hvis størrelsen ikke passer.",
      },
    ],
    faq: [
      {
        question: "Hvordan finder jeg min ringstørrelse?",
        answer:
          "Mål diameteren på en ring, der passer, eller mål fingerens omkreds med en snor og sammenlign med butikkens størrelsesguide. Mål gerne om aftenen, hvor fingeren er lidt større, og vælg en størrelse, der stadig kan passes over knoen uden at stramme.",
      },
      {
        question: "Kan jeg bade med mine smykker?",
        answer:
          "Butikken beskriver smykkerne som vandfaste, men det betyder ikke, at alle materialer tåler alle former for vand og kemikalier. Følg plejeanvisningen, og undgå langvarig kontakt med saltvand, klorvand og sæbe, hvis du vil bevare udseendet længst muligt.",
      },
    ],
  },
};

export function getStoreDeepContent(slug: string): StoreDeepContent | undefined {
  return CONTENT[slug];
}

export function mergeStoreDeepContent(
  base: StoreSeoContent,
  deep: StoreDeepContent | undefined,
): StoreSeoContent {
  if (!deep) return base;

  const headings = new Set(base.sections.map((section) => section.heading));
  const questions = new Set(base.faq.map((item) => item.question));

  return {
    ...base,
    intro: `${base.intro} Nedenfor finder du en uddybende købsguide med konkrete overvejelser, så du kan vurdere butikken og et eventuelt tilbud på et mere oplyst grundlag.`,
    sections: [
      ...base.sections,
      ...deep.sections.filter((section) => !headings.has(section.heading)),
    ],
    faq: [
      ...base.faq,
      ...deep.faq.filter((item) => !questions.has(item.question)),
    ],
  };
}
