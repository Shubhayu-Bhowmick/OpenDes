/*
  Every price and credit cost in one place. Safe to import anywhere (no secrets).
  Amounts are in paise to avoid rounding: 99900 = ₹999.00.

  Our cost per action, roughly (December 2026 prices):
  - a new site with Sonnet 5.5: about ₹5
  - a change with Haiku 5.5: under ₹0.50
  So 1 credit is sold at about ₹1.50, which covers AI cost, PayU's fee
  and abuse, and leaves margin.

  We charge only for what costs us money: AI work, as credits.
  Publishing is free, on an OpenDes address or on a domain the owner
  already has (custom domains and their SSL cost us nothing on Vercel Pro).
*/

export const CREDIT_COST = {
  /** Building a brand-new site from a message. */
  build: 10,
  /** Each change asked for in the builder chat. */
  edit: 1,
} as const;

/** Credits every new account gets once: one site plus about 20 changes. */
export const WELCOME_CREDITS = 30;

export const CREDIT_PACKS = [
  { id: "credits-100", name: "100 credits", credits: 100, amountPaise: 14900 },
  { id: "credits-300", name: "300 credits", credits: 300, amountPaise: 39900 },
] as const;

export type PackId = (typeof CREDIT_PACKS)[number]["id"];


export function rupees(paise: number) {
  const value = paise / 100;
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: value % 1 === 0 ? 0 : 2 })}`;
}

/** PayU wants a plain decimal amount, e.g. "999.00". */
export function payuAmount(paise: number) {
  return (paise / 100).toFixed(2);
}
