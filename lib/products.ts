import raw from "@/content/products.json";
import meta from "@/content/products-meta.json";

export type Product = {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  image: string;
  url: string;
  store: string;
  description?: string;
  checkedAt?: string | null;
};

// AdSense-safe catalogue: no adult products and no alcohol. The stores still
// exist as shops, but their adult/alcohol items are not listed or linked here.
const ADULT_PATTERN =
  /(\bintim\b|intimlegetøj|voksen\s*legetøj|glidecreme|kondom|\bham\b|stimulans|sexlegetøj|dildo|vibrator|anal|bdsm|erotisk)/iu;
const ALCOHOL_PATTERN =
  /((?<![\p{L}\p{N}])vin(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])vins(?![\p{L}\p{N}])|vin & cocktail|cocktail|(?<![\p{L}\p{N}])øl(?![\p{L}\p{N}])|øllen|spiritus|whisky|vodka|prosecco|champagne|\bcider\b|likør|snaps|(?<![\p{L}\p{N}])rom(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])gin(?![\p{L}\p{N}])|averna|campari)/iu;

function isSafeProduct(product: Product): boolean {
  const haystack = `${product.category} ${product.name}`;
  if (ADULT_PATTERN.test(haystack)) return false;
  if (ALCOHOL_PATTERN.test(haystack)) return false;
  if (!product.category || product.category === "None") return false;
  const read = product.checkedAt ? Date.parse(product.checkedAt) : Number.NaN;
  if (!Number.isFinite(read) || Date.now() - read > 48 * 60 * 60 * 1000) return false;
  return Boolean(product.name && product.price > 0 && product.url);
}

export const PRODUCTS: Product[] = (raw as Product[]).filter(isSafeProduct);

export const PRODUCT_GROUPS = [
  "Elektronik",
  "Hjem & have",
  "Køkken",
  "Mad & drikke",
  "Skønhed & pleje",
  "Tøj, sko & accessories",
  "Legetøj & børn",
  "Sport & fritid",
  "Bøger & kontor",
  "Kæledyr",
  "Bil & værktøj",
  "Andet",
] as const;

export type ProductGroup = (typeof PRODUCT_GROUPS)[number];

const GROUP_RULES: { group: ProductGroup; pattern: RegExp }[] = [
  {
    group: "Kæledyr",
    pattern: /(hund|kat\b|katte|kæledyr|akvarie|fugl|kanin|dyrefoder|pet)/i,
  },
  {
    group: "Bil & værktøj",
    pattern: /(bil\b|biltilbehør|auto\b|cykel|elbil|dæk|motor|værktøj|vaerktoej|haveredskab|slibemaskine|boremaskine|hammer|skruer)/i,
  },
  {
    group: "Legetøj & børn",
    pattern: /(legetøj|legetoej|leg\b|lego|brio|schleich|dukke|bamse|pusl|figur|spil\b|spillekonsol|playstation|xbox|nintendo|baby|børn|boern|sutte|barnevogn|børneværelse)/i,
  },
  {
    group: "Sport & fritid",
    pattern: /(sport|fitness|træning|traening|løb|loeb|cykel|outdoor|fiskeri|jagt|camping|vandring|ski|fodbold|golf|yoga|svøm)/i,
  },
  {
    group: "Bøger & kontor",
    pattern: /(bog|bøger|boeger|papir|kontor|label|labelwriter|p-touch|dymo|brother ql|pen|blyant|notesbog|aarboeger|årbøger|ungdomsboeger|boerneboeger)/i,
  },
  {
    group: "Skønhed & pleje",
    pattern: /(hud|hår|haar|makeup|parfume|pleje|barber|skæg|tand|hygiejne|creme|serum|shampoo|balsam|deo|negl|øjen|oejen|læbe|laeber|ansigt|krop|bad|velvære|velvaere|beauty|styling|epilator|føntørrer|foentoerrer|glattejern|krøllejern)/i,
  },
  {
    group: "Tøj, sko & accessories",
    pattern: /(tøj|toej|mode|sko\b|sneaker|støvle|stoevle|taske|smykke|ur\b|armbåndsur|armbaand|accessor|jakke|kjole|bukser|trøje|troejer|strømper|undertøj|badebukser|solbriller|bælte)/i,
  },
  {
    group: "Mad & drikke",
    pattern: /(mad\b|mad og drikke|drikke|dagligvare|økologisk|oekologisk|supermarked|fødevare|foedevare|kaffe|te\b|sodavand|snack|chokolade|slik|krydderi|olie)/i,
  },
  {
    group: "Køkken",
    pattern: /(køkken|koekken|airfryer|blender|kaffemaskine|espresso|elkedel|toast|gryde|pande|kniv|service|tallerken|glas\b|opvask|køleskab|ovn|mikrobølge|sodavandsmaskine|vaffeljern|grill)/i,
  },
  {
    group: "Hjem & have",
    pattern: /(hjem|hus\b|have\b|bolig|indretning|møbel|moebel|stol|bord|lampe|seng|madras|tæppe|taeppe|opbevaring|rengøring|rengoering|støvsuger|stoevsuger|vask|tørre|toerre|badeværelse|spejl|luftrenser|varme|radiator|havemøbel|planter|potter|drivhus)/i,
  },
  {
    group: "Elektronik",
    pattern: /(elektronik|tv\b|fjernsyn|høretelefon|hoereboen|headset|speaker|højttaler|hoejttaler|mobil|telefon|tablet|computer|pc\b|laptop|bærbar|baerbar|skærm|skaerm|monitor|tastatur|mus\b|printer|blæk|blaek|toner|kabel|oplader|powerbank|batteri|smart home|gaming|kamera|foto|projektor|dron|router|netværk|netvaerk|ssd|harddisk|ram\b|cpu|gpu|grafikkort|usb|webcam|mikrofon|streaming|vr\b|apple|samsung|sony|philips|dyson|bosch|lg\b)/i,
  },
];

/**
 * The raw feeds contain hundreds of shop-specific categories ("P-touch 1000",
 * "LabelWriter 330 Turbo", "None"). A dozen broad groups are easier to browse
 * and do not pretend that every shop taxonomy is a separate category.
 */
export function getProductGroup(product: Product): ProductGroup {
  const haystack = `${product.category} ${product.name}`;
  for (const rule of GROUP_RULES) {
    if (rule.pattern.test(haystack)) return rule.group;
  }
  return "Andet";
}

export const PRODUCT_GROUP_COUNTS = PRODUCT_GROUPS.map((group) => ({
  group,
  count: PRODUCTS.filter((product) => getProductGroup(product) === group).length,
})).filter((entry) => entry.count > 0);

/**
 * A varied first page: a few products from every broad group instead of the
 * first rows of one store's feed. Products without an image are skipped.
 */
export function getShowcaseProducts(limit = 48): Product[] {
  const buckets = new Map<ProductGroup, Product[]>();
  for (const product of PRODUCTS) {
    if (!product.image) continue;
    const group = getProductGroup(product);
    const bucket = buckets.get(group) ?? [];
    if (bucket.length < 8) {
      bucket.push(product);
      buckets.set(group, bucket);
    }
  }
  const lists = [...buckets.values()];
  const result: Product[] = [];
  for (let round = 0; result.length < limit && round < 8; round += 1) {
    for (const list of lists) {
      if (list[round]) result.push(list[round]);
      if (result.length >= limit) break;
    }
  }
  return result;
}

export const PRODUCTS_UPDATED = new Date(meta.updatedAt).toLocaleDateString("da-DK", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
