export type GuideSource = { label: string; url: string };

/**
 * Per-guide sources. Each guide points to the authorities or consumer bodies
 * that are directly relevant to its topic, instead of one identical list on
 * every page. Each link points to an authority for that topic.
 */
const FORBRUG = { label: "Forbrug.dk (Konkurrence- og Forbrugerstyrelsen)", url: "https://forbrug.dk/" };
const GAVEKORT = { label: "Tænk: Gavekort og tilgodebeviser", url: "https://taenk.dk/raadgivning/rettigheder/gavekort-tilgodebevis" };
const FO = { label: "Forbrugerombudsmanden", url: "https://www.forbrugerombudsmanden.dk/" };
const TAENK = { label: "Forbrugerrådet Tænk", url: "https://taenk.dk/" };
const EMAERKET = { label: "e-mærket", url: "https://www.emaerket.dk/" };
const SIKKER = { label: "Sikker Digital (Digitaliseringsstyrelsen)", url: "https://www.sikkerdigital.dk/" };
const KFST = { label: "Konkurrence- og Forbrugerstyrelsen", url: "https://kfst.dk/" };
const SPARENERGI = { label: "Energistyrelsen – SparEnergi", url: "https://sparenergi.dk/" };
const BOLIUS = { label: "Bolius – Boligejernes Videncenter", url: "https://www.bolius.dk/" };
const FOEDEVARE = { label: "Fødevarestyrelsen", url: "https://www.foedevarestyrelsen.dk/" };
const MILJO = { label: "Miljøstyrelsen", url: "https://mst.dk/" };
const SIK = { label: "Sikkerhedsstyrelsen", url: "https://www.sik.dk/" };
const AMW = { label: "Arbejdsmiljøweb", url: "https://www.arbejdsmiljoweb.dk/" };
const SPILD = { label: "Stop Spild Af Mad", url: "https://stopspildafmad.dk/" };

const SOURCES: Record<string, GuideSource[]> = {
  "gennemskue-et-godt-tilbud": [FO, TAENK, EMAERKET],
  "sammenlign-dagligvarepriser": [TAENK, FOEDEVARE, EMAERKET],
  "elektroniktilbud-tjekliste": [SIKKER, SPARENERGI, TAENK],
  "affiliate-links-forklaret": [FO, EMAERKET],
  "fortrydelsesret-og-retur": [FO, KFST, EMAERKET],
  "saadan-bruger-du-en-rabatkode": [FO, EMAERKET],
  "mobilabonnement-sammenlign": [TAENK, FO, KFST],
  "brugt-elektronik-sikkert": [SIKKER, TAENK, EMAERKET],
  "energibesparelse-derhjemme": [SPARENERGI, BOLIUS, TAENK],
  "hjemmekontor-paa-budget": [AMW, TAENK, EMAERKET],
  "sportstoej-og-sko": [TAENK, EMAERKET, FO],
  "hudpleje-rutine": [MILJO, TAENK, EMAERKET],
  "legetoej-i-hverdagen": [SIK, TAENK, EMAERKET],
  "baeredygtig-mode": [MILJO, TAENK, EMAERKET],
  "indretning-af-lille-lejlighed": [BOLIUS, TAENK],
  "hundefoder-og-kaeledyr": [FOEDEVARE, TAENK, EMAERKET],
  "julemad-uden-overforbrug": [FOEDEVARE, TAENK, SPILD],
  "julegaver-under-300-kroner": [FORBRUG, GAVEKORT, FO],
};

export function getGuideSources(slug: string): GuideSource[] {
  return SOURCES[slug] ?? [FO, TAENK, EMAERKET];
}
