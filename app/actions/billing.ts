"use server";

import { headers } from "next/headers";
import { customAlphabet } from "nanoid";
import { z } from "zod";
import { betaMode, modelFor, modelLabel } from "@/lib/llm/models";
import { isTeam } from "@/lib/auth/access";
import { currentUser } from "@/lib/auth/session";
import { betaLimits, usageStore } from "@/lib/store/usage";
import { creditBalance, creditsEnforced } from "@/lib/billing/credits";
import { PRICE_BOOK, formatPrice, packName, payuAmount, type Currency, type Pack } from "@/lib/billing/plans";
import { visitorCurrency } from "@/lib/geo";
import { buildPaymentForm, payuEnabled, payuMode } from "@/lib/payments/payu";
import { readOwnerId, ensureOwnerId } from "@/lib/owner";
import { billingStore } from "@/lib/store/billing";
import { sites } from "@/lib/store/sites";

export type BillingState = {
  creditsEnforced: boolean;
  paymentsEnabled: boolean;
  testMode: boolean;
  balance: number;
  /** Prices for the visitor's region, decided on the server from their country. */
  currency: Currency;
  packs: Pack[];
  /** The free beta: what's left today, and which model does the work. Null outside the beta. */
  beta: { designsLeft: number; changesLeft: number; designs: number; changes: number; model: string } | null;
};

export async function getBillingState(): Promise<BillingState> {
  const owner = await readOwnerId();
  // The team builds without credits.
  const enforced = creditsEnforced() && !isTeam(await currentUser());
  const currency = await visitorCurrency();
  return {
    currency,
    packs: PRICE_BOOK[currency],
    creditsEnforced: enforced,
    paymentsEnabled: payuEnabled(),
    testMode: payuMode() === "test",
    balance: owner && enforced ? await creditBalance(owner) : 0,
    beta: betaMode() ? await betaState(owner) : null,
  };
}

async function betaState(owner: string | null) {
  const limits = betaLimits();
  const used = owner ? await usageStore().used(owner) : { design: 0, change: 0 };
  const writer = modelFor("generate");
  return {
    designs: limits.design,
    changes: limits.change,
    designsLeft: Math.max(0, limits.design - used.design),
    changesLeft: Math.max(0, limits.change - used.change),
    model: writer ? modelLabel(writer.id) : "demo mode",
  };
}

const newTxnId = customAlphabet("abcdefghijklmnopqrstuvwxyz0123456789", 20);

const checkoutSchema = z.object({
  kind: z.enum(["credits"]),
  siteId: z.string().min(1).max(40),
  packId: z.string().optional(),
  name: z.string().trim().min(1, "Enter your name.").max(60),
  email: z.email("That email doesn't look right.").max(254),
  phone: z.string().max(20),
});

/** Indian numbers become 10 digits; others keep their country code, digits only. */
function cleanPhone(raw: string, currency: Currency): string | null {
  const digits = raw.replace(/\D/g, "");
  const indian = digits.replace(/^(91|0)(?=\d{10}$)/, "");
  if (/^[6-9]\d{9}$/.test(indian)) return indian;
  if (currency === "INR") return null;
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutResult =
  | { ok: true; action: string; fields: Record<string, string> }
  | { ok: false; error: string };

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return process.env.OPENDES_PUBLIC_URL?.replace(/\/$/, "") ?? `${proto}://${host}`;
}

export async function startCheckout(input: CheckoutInput): Promise<CheckoutResult> {
  if (!payuEnabled()) return { ok: false, error: "Payments aren't set up on this server yet." };
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your details." };
  const { kind, siteId, packId, name, email, phone: rawPhone } = parsed.data;

  const owner = await ensureOwnerId();
  if (!owner) return { ok: false, error: "Sign in to buy credits." };
  const site = await sites().getSite(siteId);
  if (!site || site.ownerId !== owner) return { ok: false, error: "Site not found." };

  // The region comes from the request, never from the browser.
  const currency = await visitorCurrency();
  const phone = cleanPhone(rawPhone, currency);
  if (!phone) {
    return {
      ok: false,
      error: currency === "INR" ? "Enter a 10-digit mobile number." : "Enter your phone number with country code, like +1 415 555 0100.",
    };
  }
  const pack = PRICE_BOOK[currency].find((p) => p.id === packId);
  if (!pack) return { ok: false, error: "Pick a credit pack." };
  const product = `OpenDes ${packName(pack)}${currency === "INR" ? "" : ` (${formatPrice(pack.price, currency)})`}`;
  const amountPaise = pack.chargePaise;
  const credits = pack.credits;

  const txnid = `od${newTxnId()}`;
  try {
    await billingStore().createOrder({
      txnid, ownerId: owner, kind, siteId, product, amountPaise, credits, name, email, phone,
      currency, displayPrice: pack.price,
    });
  } catch (error) {
    console.error("checkout: could not create order", error instanceof Error ? error.message : error);
    return { ok: false, error: "Couldn't start the payment. Try again in a minute." };
  }

  const base = await origin();
  const back = `${base}/api/payments/payu/return`;
  const form = buildPaymentForm({
    txnid,
    amount: payuAmount(amountPaise),
    productinfo: product,
    firstname: name,
    email,
    phone,
    udf1: kind,
    udf2: siteId,
    surl: back,
    furl: back,
  });
  return { ok: true, ...form };
}
