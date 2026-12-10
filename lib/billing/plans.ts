/*
  Every price and credit cost in one place. Safe to import anywhere (no secrets).
  Amounts are in paise to avoid rounding: 99900 = ₹999.00.

  Our cost per action, roughly (December 2026 prices):
  - a new site with Sonnet 5.5: about ₹5
  - a change with Haiku 5.5: under ₹0.50
  So 1 credit is sold at about ₹1.50, which covers AI cost, PayU's fee
  and abuse, and leaves margin.
*/

export const CREDIT_COST = {
  /** Building a brand-new site from a message. */
  build: 10,
  /** Each change asked for in the builder chat. */
  edit: 1,
} as const;

/** Credits every new account gets once: one site plus about 20 changes. */
export const WELCOME_CREDITS = 30;

export const PUBLISH = {
  id: "publish",
  name: "Publish your website",
  amountPaise: 99900,
  /** Credits included with publishing, for later changes. */
  credits: 100,
  includes: [
    "Your site live on a free OpenDes address",
    "Hosting for as long as you keep the site",
    "100 credits for changes",
    "Call and WhatsApp buttons, Hindi and English",
  ],
} as const;

export const CREDIT_PACKS = [
  { id: "credits-100", name: "100 credits", credits: 100, amountPaise: 14900 },
  { id: "credits-300", name: "300 credits", credits: 300, amountPaise: 39900 },
] as const;

export type PackId = (typeof CREDIT_PACKS)[number]["id"];

/** Planned, not built yet. Shown on the rates list. */
export const DOMAIN_PER_YEAR_PAISE = 79900;

export function rupees(paise: number) {
  const value = paise / 100;
  return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: value % 1 === 0 ? 0 : 2 })}`;
}

/** PayU wants a plain decimal amount, e.g. "999.00". */
export function payuAmount(paise: number) {
  return (paise / 100).toFixed(2);
}
