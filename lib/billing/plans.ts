/*
  Every price and credit cost in one place. Safe to import anywhere (no secrets).
  Money is in minor units (paise or cents) to avoid rounding.

  Our cost per action, roughly (December 2026 prices):
  - a new site (Sonnet 5.5 writes about 8k tokens of HTML): about ₹8
  - a redesign (Sonnet rewrites the page): about ₹6 to ₹9
  - a change (Haiku 5.5 writes small edits): well under ₹1
  Automatic repairs after a failed check are free for the owner.
  Credits never expire.

  We charge only for what costs us money: AI work, as credits.
  Publishing is free, on an OpenDes address or on a domain the owner
  already has (custom domains and their SSL cost us nothing on Vercel Pro).

  Regional prices: visitors see a price in their own currency (rupees in
  India, euros across Europe, pounds in the UK, and so on; US dollars
  elsewhere). PayU India always charges in rupees, so every local price
  has a fixed rupee charge worked out from INR_PER below. With PayU's
  Dynamic Currency Conversion on, foreign cards see the amount in their
  own currency. Update INR_PER when rates move a lot (checked December 2026).
*/

export const CREDIT_COST = {
  /** A brand-new site: the AI designs and writes the whole page (about ₹8 on Sonnet). */
  build: 20,
  /** A new look for an existing site: the whole page again (Sonnet). */
  redesign: 8,
  /** A change: small edits to the page (Haiku, well under ₹1). */
  edit: 1,
} as const;

/** Credits every new account gets once: one site plus about 20 changes. */
export const WELCOME_CREDITS = 40;

export type Currency = "INR" | "USD" | "EUR" | "GBP" | "CAD" | "AUD" | "SGD" | "AED";
export type PackId = "credits-100" | "credits-200";

export type Pack = {
  id: PackId;
  credits: number;
  /** Price shown to the visitor, in minor units of their currency. */
  price: number;
  /** What PayU actually charges, in paise. */
  chargePaise: number;
};

/** Rupees per unit of each currency, mid-market, early December 2026. */
export const INR_PER: Record<Currency, number> = {
  INR: 1,
  USD: 95,
  EUR: 104,
  GBP: 124,
  CAD: 66.5,
  AUD: 63,
  SGD: 74,
  AED: 25.9,
};

/** Shelf prices per currency, in minor units: [100 credits, 200 credits]. */
const SHELF: Record<Currency, [number, number]> = {
  INR: [9900, 17900],
  USD: [499, 899],
  EUR: [499, 899],
  GBP: [399, 749],
  CAD: [699, 1249],
  AUD: [749, 1349],
  SGD: [649, 1199],
  AED: [1900, 3400],
};

const toPaise = (minor: number, currency: Currency) => Math.round((minor / 100) * INR_PER[currency]) * 100;

export const PRICE_BOOK: Record<Currency, Pack[]> = Object.fromEntries(
  (Object.keys(SHELF) as Currency[]).map((currency) => {
    const [small, large] = SHELF[currency];
    return [
      currency,
      [
        { id: "credits-100", credits: 100, price: small, chargePaise: toPaise(small, currency) },
        { id: "credits-200", credits: 200, price: large, chargePaise: toPaise(large, currency) },
      ],
    ];
  }),
) as Record<Currency, Pack[]>;

// Europe sees euros, inside and outside the eurozone (except the UK).
const EUROPE = new Set(
  "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE NO IS CH LI MC SM VA AD ME AL BA RS MK MD UA".split(" "),
);
const BY_COUNTRY: Record<string, Currency> = { IN: "INR", GB: "GBP", CA: "CAD", AU: "AUD", SG: "SGD", AE: "AED" };

/** The currency we show a visitor from this country. */
export function currencyForCountry(country: string | null | undefined): Currency {
  const code = country?.toUpperCase() ?? "";
  return BY_COUNTRY[code] ?? (EUROPE.has(code) ? "EUR" : "USD");
}

const LOCALE: Record<Currency, string> = {
  INR: "en-IN",
  USD: "en-US",
  EUR: "en-IE",
  GBP: "en-GB",
  CAD: "en-CA",
  AUD: "en-AU",
  SGD: "en-SG",
  AED: "en-AE",
};

export function formatPrice(minor: number, currency: Currency) {
  const value = minor / 100;
  return new Intl.NumberFormat(LOCALE[currency], {
    style: "currency",
    currency,
    currencyDisplay: currency === "CAD" || currency === "AUD" || currency === "SGD" ? "narrowSymbol" : "symbol",
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/** An amount in US dollars, shown in the visitor's currency, rounded to look like a price. */
export function fromUsd(usd: number, currency: Currency) {
  const local = (usd * INR_PER.USD) / INR_PER[currency];
  const rounded = local >= 100 ? Math.round(local / 10) * 10 : Math.round(local);
  return formatPrice(rounded * 100, currency);
}

export function packName(pack: Pack) {
  return `${pack.credits} credits`;
}

/** PayU wants a plain decimal rupee amount, e.g. "465.00". */
export function payuAmount(paise: number) {
  return (paise / 100).toFixed(2);
}
