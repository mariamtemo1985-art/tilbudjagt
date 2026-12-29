import rawStores from "@/content/stores.json";

export type StoreCategory =
  | "dagligvarer"
  | "elektronik"
  | "hjem"
  | "mode"
  | "skoenhed"
  | "sport"
  | "stormagasin"
  | "pleje";

export type StoreSpecialty =
  | "tv-lyd"
  | "computer"
  | "mobil"
  | "printer"
  | "batterier"
  | "kamera";

export type StoreNetwork =
  | "Awin"
  | "Adtraction"
  | "Partner-ads"
  | "Adservice"
  | "Impact";

/**
 * partner   = godkendt partneraftale; linket er et tracking-link og skal mærkes som reklame.
 * directory = butikken findes, men der er ingen godkendt aftale; linket er et almindeligt
 *             link uden provision og må ikke præsenteres som et tilbud.
 */
export type StoreStatus = "partner" | "directory";

export type Store = {
  slug: string;
  name: string;
  category: StoreCategory;
  specialty?: StoreSpecialty;
  status: StoreStatus;
  website?: string;
  network?: StoreNetwork;
  affiliateUrl?: string;
  description: { da: string; };
  checkedAt?: string;
};

export const STORE_CATEGORIES: Record<
  StoreCategory,
  { da: string; }
> = {
  dagligvarer: { da: "Supermarkeder", },
  elektronik: { da: "Elektronik", },
  hjem: { da: "Hjem & bolig", },
  mode: { da: "Mode", },
  skoenhed: { da: "Skønhed", },
  sport: { da: "Sport & fritid", },
  stormagasin: { da: "Stormagasin", },
  pleje: { da: "Personlig pleje", },
};

export const STORE_SPECIALTIES: Record<
  StoreSpecialty,
  { da: string; }
> = {
  "tv-lyd": { da: "TV & lyd", },
  computer: {
    da: "Computere & tilbehør",
          },
  mobil: { da: "Mobil & tablet", },
  printer: { da: "Printer & blæk", },
  batterier: {
    da: "Batterier & ladere",
          },
  kamera: { da: "Kamera & foto", },
};

import { isRetiredStore } from "./retired-affiliates";

/** Retired programs (content/retired-affiliates.json) never render a store page. */
export const STORES: Store[] = (rawStores as Store[]).filter((store) => !isRetiredStore(store));

export function getStore(slug: string): Store | undefined {
  return STORES.find((store) => store.slug === slug);
}

export function getStoreCategoryLabel(
  store: Store,
  lang: "da" = "da",
): string {
  if (store.specialty) return STORE_SPECIALTIES[store.specialty][lang];
  return STORE_CATEGORIES[store.category][lang];
}

export function isAffiliateLink(store: Store): boolean {
  return store.status === "partner" && Boolean(store.affiliateUrl);
}
