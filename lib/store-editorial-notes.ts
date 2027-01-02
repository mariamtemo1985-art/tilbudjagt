/**
 * Round 18 (31 Dec 2026): one short editorial note per indexable store and
 * category. These are TilbudJagt's own remarks about the shop's role in our
 * overview — why we link the way we do and what to watch — not feed data and
 * no invented prices, ratings, addresses or delivery promises.
 */
export const STORE_EDITORIAL_NOTES: Record<string, string> = {
  beauty4me:
    "Beauty4ME er en lille dansk webshop. Vi viser kun de apparater, der står i det godkendte partnerfeed, og vi anbefaler at læse butikkens egen beskrivelse af hvert apparat, før du vælger.",
  boozt:
    "Boozt er i vores oversigt et direkte link uden partneraftale. Derfor viser vi ingen Boozt-priser eller -koder her; sortiment og størrelser tjekker du hos Boozt selv.",
  brusefilteret:
    "Brusefilteret er en lille, specialiseret butik. Filtrer og brusehoveder skal passe til din vandhane, så sammenlign gevind og størrelse på butikkens produktside, ikke kun billedet.",
  bymoller:
    "Bymøller sælger computere og elektronik. Tilbud herfra kan skifte hurtigt, og vi viser derfor altid feedets dato ved siden af prisen.",
  "care-copenhagen":
    "Care Copenhagen er et hårstylingbrand med egne produkter. Vi har en godkendt partneraftale, men viser først et tilbud, når der er et aktuelt, dateret produkt i feedet.",
  dyson:
    "Dyson er et internationalt brand. Vær opmærksom på, at modeller ofte har samme navn med forskellige versioner og tilbehør; sammenlign modelnummeret, ikke kun navnet.",
  elgiganten:
    "Elgiganten er en fysisk kæde og webshop. Vi har ikke en partneraftale, så vi viser ingen egne priser; en demo i et varehus er ofte det bedste tjek, før du bestiller online.",
  "fit-fun":
    "fit-fun sælger saunatæpper og restitutionsudstyr. Sådan udstyr fylder, og der kan være regler for strøm og brug; læs butikkens produktinfo og brugervejledning, før du køber.",
  flicks:
    "FLICKS laver skærmløse retrokameraer. Modellerne ligner hinanden på billederne, så se efter forskelle i filmformat, batteri og tilbehør på butikkens side.",
  "global-urban-jewelry":
    "Global Urban Jewelry laver vandfaste smykker i guld- og sølvlook. Materialet er ikke ædelmetal, og vi skriver det, så du kan sammenligne med f.eks. Goldi på et rigtigt grundlag.",
  goldi:
    "Goldi sælger ægte smykker af ædelmetal. For at sammenligne retfærdigt skal du se på metal, vægt og størrelse; to ringe til samme pris kan have meget forskellige specifikationer.",
  gucca:
    "Gucca.dk er et stort dansk online stormagasin. Sortimentet er bredt, og vi viser kun de få varer, der kommer med et godkendt partnerlink og en dateret pris.",
  "house-lab":
    "House Lab sælger møbler, belysning og boligtekstiler med design. Rabatkoden gælder ikke nødvendigvis på kampagnepriser; læs kodevilkårene, før du bruger den.",
  hugcare:
    "Hugcare sælger velvære- og restitutionsprodukter. Partnerkoden virker efter butikkens egne vilkår, og vi har skrevet dem med på kodefeltet.",
  jysk:
    "JYSK er en boligkæde med både butikker og webshop. Vi har ikke en partneraftale, så vi viser ingen JYSK-priser her; kampagner finder du på JYSKs egen side.",
  matas:
    "Matas er en dansk skønhedskæde. Vi har ikke en partneraftale, så der er ingen Matas-koder på siden; sammenlign pris og medlemsvilkår hos Matas selv.",
  netto:
    "Netto er en dagligvarekæde uden partneraftale i vores oversigt. Vi linker derfor direkte og viser ingen egne Netto-priser; ugens tilbudsavis finder du hos Netto.",
  "okologisk-supermarked":
    "Økologisk-Supermarked sælger økologiske dagligvarer online. Tørvarer og fast sortiment er lettere at sammenligne end friske varer, hvor kvalitet og vægt varierer.",
  power:
    "POWER er en fysisk kæde og webshop. Vi har ikke en partneraftale, så vi viser ingen POWER-priser; vi viser dog de butiksadresser, vi selv har set på POWERs side.",
  proshop:
    "Proshop er en dansk elektronikbutik. Modelnummeret er det vigtigste at sammenligne; kampagnepriser kan gælde for korte perioder, så tjek kurven, før du køber.",
  sephora:
    "Sephora er en skønhedskæde med mange mærker. Vi har ikke en partneraftale, så vi viser ingen Sephora-priser; ingredienser og hudtype-tests finder du hos Sephora selv.",
  soundliving:
    "Soundliving er et dansk lydbrand. Deres højttalere sælges også via andre forhandlere, så sammenlign det samme modelnummer og se, om tilbehør følger med.",
  topsko:
    "Topsko.dk sælger sko til kvinder, mænd og børn. Størrelser varierer mellem mærker; brug butikkens størrelsestabel og læs returvilkårene, før du køber.",
  vinkoleskabet:
    "Vinkoleskabet er en specialbutik i vinkøleskabe. Mål nichen og tjek, om døren kan åbnes og hvordan flaskerne skal ligge, før du vælger model.",
};

export const CATEGORY_EDITORIAL_NOTES: Record<string, string> = {
  mobiltelefoner:
    "Vi sammenligner kun samme modelnummer og lager. Lager og farve kan ændre sig mellem to hentninger, så prisen på butikkens side er den gældende.",
  "printere-og-blaek":
    "Blækpatroner til samme printer kan hedde næsten det samme, men have forskellige ydelser. Sammenlign sidetal pr. patron, ikke kun pris.",
  luftrensere:
    "Luftrensere har forskellig kapacitet til rumstørrelse. Vælg ud fra det rum, den skal stå i, og filterprisen over tid — ikke kun dagens pris.",
  headset:
    "Støjreduktion, batteritid og pasform er det, du mærker mest i dagligdagen. Sammenlign modeller med samme brugsformål, så priserne er sammenlignelige.",
  "spil-og-gaming":
    "Konsoller sælges ofte i bundter med spil eller tilbehør. Sammenlign samme pakke; et bundt med spil kan være billigere end konsollen alene.",
};

export function getStoreEditorialNote(slug: string): string | undefined {
  return STORE_EDITORIAL_NOTES[slug];
}

export function getCategoryEditorialNote(slug: string): string | undefined {
  return CATEGORY_EDITORIAL_NOTES[slug];
}
