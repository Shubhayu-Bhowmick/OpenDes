/*
  Every price and credit cost in one place. Safe to import anywhere (no secrets).
  Amounts are in paise to avoid rounding: 99900 = ₹999.00.

  Our cost per action, roughly (December 2026 prices):
  - a new site with Sonnet 5.5: about ₹5
  - a change with Haiku 5.5: under ₹0.50
  So 1 credit costs us at most about ₹0.50. Packs sell at ₹0.90 to ₹0.99
  a credit: about 40 to 47% margin after PayU's fee, less if GST applies.
  Credits never expire.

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
  { id: "credits-100", name: "100 credits", credits: 100, amountPaise: 9900 },
  { id: "credits-200", name: "200 credits", credits: 200, amountPaise: 17900 },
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
