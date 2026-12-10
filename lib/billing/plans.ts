/*
  Every price and credit cost in one place. Safe to import anywhere (no secrets).
  Money is in minor units (paise or cents) to avoid rounding.

  Our cost per action, roughly (December 2026 prices):
  - a new site with Sonnet 5.5: about ₹5 ($0.06)
  - a change with Haiku 5.5: under ₹0.50 ($0.005)
  So 1 credit costs us at most about ₹0.50. Credits never expire.

  We charge only for what costs us money: AI work, as credits.
  Publishing is free, on an OpenDes address or on a domain the owner
  already has (custom domains and their SSL cost us nothing on Vercel Pro).

  Regional prices: visitors in India see rupees, everyone else sees US
  dollars. PayU India always charges in rupees, so each dollar price has a
  fixed rupee charge (`chargePaise`). With PayU's Dynamic Currency
  Conversion turned on, foreign cards are shown the amount in their own
  currency. Update the rupee charges if the dollar moves a lot.
*/

export const CREDIT_COST = {
  /** Building a brand-new site from a message. */
  build: 10,
  /** Each change asked for in the builder chat. */
  edit: 1,
} as const;

/** Credits every new account gets once: one site plus about 20 changes. */
export const WELCOME_CREDITS = 30;

export type Currency = "INR" | "USD";
export type PackId = "credits-100" | "credits-200";

export type Pack = {
  id: PackId;
  credits: number;
  /** Price shown to the visitor, in minor units of their currency. */
  price: number;
  /** What PayU actually charges, in paise. */
  chargePaise: number;
};

/** Rate used to set the rupee charge for dollar prices (early December 2026). */
export const USD_INR_RATE = 93;

export const PRICE_BOOK: Record<Currency, Pack[]> = {
  INR: [
    { id: "credits-100", credits: 100, price: 9900, chargePaise: 9900 },
    { id: "credits-200", credits: 200, price: 17900, chargePaise: 17900 },
  ],
  USD: [
    { id: "credits-100", credits: 100, price: 499, chargePaise: 46500 },
    { id: "credits-200", credits: 200, price: 899, chargePaise: 83700 },
  ],
};

/** India pays in rupees; every other country sees US dollars. */
export function currencyForCountry(country: string | null | undefined): Currency {
  return country?.toUpperCase() === "IN" ? "INR" : "USD";
}

export function formatPrice(minor: number, currency: Currency) {
  const value = minor / 100;
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function packName(pack: Pack) {
  return `${pack.credits} credits`;
}

/** PayU wants a plain decimal rupee amount, e.g. "465.00". */
export function payuAmount(paise: number) {
  return (paise / 100).toFixed(2);
}
