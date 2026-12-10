import "server-only";
import { headers } from "next/headers";
import { currencyForCountry, type Currency } from "@/lib/billing/plans";

/*
  The visitor's country, from the header Vercel adds to every request
  (X-Vercel-IP-Country, a 2-letter code). Vercel sets it at its edge, so it
  can't be chosen by the browser. Locally there is no header: set
  OPENDES_DEFAULT_COUNTRY (for example US) to try other regions.
*/
export async function visitorCountry(): Promise<string> {
  const country = (await headers()).get("x-vercel-ip-country")?.toUpperCase();
  if (country && /^[A-Z]{2}$/.test(country)) return country;
  return (process.env.OPENDES_DEFAULT_COUNTRY ?? "IN").toUpperCase();
}

export async function visitorCurrency(): Promise<Currency> {
  return currencyForCountry(await visitorCountry());
}
