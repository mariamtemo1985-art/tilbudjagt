export type StoreLocation = {
  name: string;
  streetAddress: string;
  postalCode: string;
  addressLocality: string;
  url: string;
  openingHours: {
    days: string[];
    opens: string;
    closes: string;
  }[];
};

/**
 * Verified from POWER's official store pages on 2026-11-29.
 * Keep this list limited to locations whose address and opening hours
 * have been checked against the official store page.
 */
export const POWER_LOCATIONS: StoreLocation[] = [
  {
    name: "POWER Horsens",
    streetAddress: "Grønlandsvej 3C",
    postalCode: "8700",
    addressLocality: "Horsens",
    url: "https://www.power.dk/butik/power-horsens/s-3820/",
    openingHours: [
      {
        days: ["Monday", "Tuesday", "Wednesday", "Thursday"],
        opens: "10:00",
        closes: "20:00",
      },
      { days: ["Friday"], opens: "10:00", closes: "18:00" },
      { days: ["Saturday", "Sunday"], opens: "10:00", closes: "20:00" },
    ],
  },
  {
    name: "POWER Aalborg",
    streetAddress: "Løven 25",
    postalCode: "9200",
    addressLocality: "Aalborg SV",
    url: "https://www.power.dk/butik/power-aalborg/s-3807/",
    openingHours: [
      {
        days: ["Monday", "Tuesday", "Wednesday", "Thursday"],
        opens: "10:00",
        closes: "20:00",
      },
      { days: ["Friday"], opens: "10:00", closes: "18:00" },
      { days: ["Saturday", "Sunday"], opens: "10:00", closes: "20:00" },
    ],
  },
];
