import type { ReactNode } from "react";

/**
 * Round 18 (31 Dec 2026): one written method block for every store and
 * category page — how we compare, how a saving is calculated, when we last
 * checked, what the store itself says about shipping/returns/warranty, and
 * an editorial note written by the editor (not copied from a feed).
 * Nothing here is invented: dates come from our own data, and the
 * shipping line is shown only with the date we read it on the store's page.
 */
export type ReadMethodProps = {
  /** "store" or "category": used by check-visual (round18) to assert presence. */
  kind: "store" | "category";
  name: string;
  /** Dates already formatted for readers, e.g. «19. december 2026». */
  infoSet?: string | null;
  linkChecked?: string | null;
  pricesRead?: string | null;
  couponsReviewed?: string | null;
  shipping?: { text: string; set: string } | null;
  shippingSet?: string | null;
  editorialNote?: string;
  /** Category pages compare across stores; store pages do not. */
  acrossStores?: boolean;
  children?: ReactNode;
};

export default function ReadMethod({
  kind,
  name,
  infoSet,
  linkChecked,
  pricesRead,
  couponsReviewed,
  shipping,
  shippingSet,
  editorialNote,
  acrossStores = false,
  children,
}: ReadMethodProps) {
  const checked: string[] = [];
  if (infoSet) checked.push(`butiksinfo set ${infoSet}`);
  if (linkChecked) checked.push(`partnerlink tjekket ${linkChecked}`);
  if (pricesRead) checked.push(`priser hentet ${pricesRead}`);
  if (couponsReviewed) checked.push(`koder gennemgået ${couponsReviewed}`);

  return (
    <section
      className="tj-method"
      data-read-method={kind}
      aria-labelledby={`read-method-${kind}`}
    >
      <div>
        <h2 id={`read-method-${kind}`}>Sådan læser vi {name}</h2>
      </div>
      <dl>
        <dt>Sammenligningsmetode</dt>
        <dd data-method="compare">
          Vi sammenligner samme model eller varenummer, samme størrelse og samme
          farve. Vi viser kun priser, der kommer fra butikkens godkendte
          partnerfeed eller fra butikkens egen side.
          {acrossStores
            ? " Når flere butikker har samme vare, sorterer vi efter den laveste pris, vi har data på."
            : " Placeringer kan ikke købes, og provisionen ændrer ikke prisen for dig."}
        </dd>
        <dt>Sådan beregnes besparelsen</dt>
        <dd data-method="discount">
          Besparelse i procent = (førpris − tilbudspris) ÷ førpris × 100, rundet
          til nærmeste hele procent. Førprisen er butikkens egen førpris i
          feedet. Den pris, du ser i butikkens kurv, er altid den gældende.
        </dd>
        <dt>Hvornår vi tjekkede</dt>
        <dd data-method="checked">
          {checked.length > 0
            ? `${checked.join(" · ")}.`
            : "Vi opdaterer datoen, hver gang vi læser butikkens side."}
        </dd>
        <dt>Fragt, retur og garanti</dt>
        <dd data-method="shipping">
          {shipping && shippingSet
            ? `${shipping.text} Læst på butikkens egen side (set ${shippingSet}). Garanti og fortrydelsesret følger butikkens handelsbetingelser og dansk forbrugerlovgivning.`
            : "Vi har ikke læst butikkens fragt-, retur- og garanti­vilkår. Se dem i butikkens egne handelsbetingelser, før du køber."}
        </dd>
        {editorialNote && (
          <>
            <dt>Redaktionelt notat</dt>
            <dd data-method="note">{editorialNote}</dd>
          </>
        )}
      </dl>
      {children}
      <p className="store-seo-byline" data-editor="1">Af Mariam, redaktør</p>
    </section>
  );
}
