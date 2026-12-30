// Round 13 gate: compound search matching and deal variety (lib/search-match.mjs).
import assert from "node:assert/strict";
import { queryMatches, tokenMatches, squash, dealFamily, diversify } from "../lib/search-match.mjs";

const toks = (s) => squash(s).length && String(s).toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean);

// 1. spejlæg finds «Spejle æg» (Proshop) and «Spejle æg / Spejlæg Brætspil - Danspil» (Gucca.dk).
assert.equal(tokenMatches("spejlæg", toks("Danspil Spejle æg")), true, "spejlæg → Danspil Spejle æg");
assert.equal(tokenMatches("spejlæg", toks("Spejle æg / Spejlæg Brætspil - Danspil")), true, "spejlæg → Gucca title");
assert.equal(queryMatches(["spejlæg"], toks("Danspil Spejle æg")), true);
assert.equal(queryMatches(["spejle", "æg"], toks("Danspil Spejle æg")), true);
// Separators and spaces are removed before matching.
assert.equal(tokenMatches("spejle-æg", toks("Danspil Spejle æg")), true, "separator ignored");
assert.equal(tokenMatches("spejle æg", toks("Danspil Spejle æg")), true, "space ignored");
assert.equal(tokenMatches("spejleæg", toks("Spejlæg Brætspil")), false, "no reverse split guess");
// Single-token prefix rule unchanged.
assert.equal(tokenMatches("brætspi", toks("Brætspil")), true);
assert.equal(tokenMatches("br", toks("Brætspil")), false, "short query needs exact token");
assert.equal(tokenMatches("økologisk", toks("Økologisk-Supermarked")), true, "hyphen store name");
// Compound split must respect word boundaries: no false positives.
assert.equal(tokenMatches("spejlgris", toks("Spejle æg")), false);
assert.equal(tokenMatches("spejleægg", toks("Spejle æg")), false);
assert.equal(tokenMatches("lotionmoisturizing", toks("Lotion Moisturizing - 148 ml - Coola")), true);
assert.equal(tokenMatches("xyzwave", toks("Wave Beige")), false);

// 2. Colour variants of one product share a family; other products do not.
const f = (title, storeSlug = "soundliving") => dealFamily({ title, storeSlug });
assert.equal(f("Soundliving Wave Beige"), f("Soundliving Wave Gold"));
assert.equal(f("Soundliving Wave Navy"), f("Soundliving Wave Beige"));
assert.equal(f("Soundliving Soul Silver"), f("Soundliving Soul Navy"));
assert.equal(f("Premium Brusesæt 2.0 - Sort/bronze"), f("Premium Brusesæt 2.0 - Krom"));
assert.notEqual(f("Soundliving Wave Beige"), f("Soundliving Soul Silver"));
assert.notEqual(f("Soundliving Wave Beige", "a"), f("Soundliving Wave Beige", "b"), "store is part of family");

// 3. diversify: stable, lossless, never two same-family neighbours.
const items = [
  "Soundliving Wave Beige", "Soundliving Wave Gold", "Soundliving Wave Navy",
  "Offi Epson 405XXL", "Soundliving Soul Silver", "Soundliving Soul Navy",
  "Hugcare HugPocket", "Premium Brusesæt 2.0 - Sort/bronze",
].map((title, i) => ({ title, storeSlug: title.startsWith("Offi") ? "offi" : title.startsWith("Hugcare") ? "hugcare" : title.startsWith("Premium") ? "brusefilteret" : "soundliving", i }));
const out = diversify(items);
assert.equal(out.length, items.length, "nothing dropped");
assert.deepEqual([...out].sort((a, b) => a.i - b.i), items, "same items");
for (let i = 1; i < out.length; i++) {
  assert.notEqual(dealFamily(out[i]), dealFamily(out[i - 1]), `adjacent variants at ${i}`);
}
// Ties keep their original order (stable): first item stays first.
assert.equal(out[0], items[0]);
// Empty and single input.
assert.deepEqual(diversify([]), []);
assert.deepEqual(diversify([items[3]]), [items[3]]);
console.log("search-match: all assertions passed");
