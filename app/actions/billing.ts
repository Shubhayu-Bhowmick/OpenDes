"use server";

import { headers } from "next/headers";
import { customAlphabet } from "nanoid";
import { z } from "zod";
import { creditBalance, creditsEnforced, publishNeedsPayment } from "@/lib/billing/credits";
import { CREDIT_PACKS, PUBLISH, payuAmount } from "@/lib/billing/plans";
import { buildPaymentForm, payuEnabled, payuMode } from "@/lib/payments/payu";
import { readOwnerId, ensureOwnerId } from "@/lib/owner";
import { billingStore } from "@/lib/store/billing";
import { sites } from "@/lib/store/sites";

export type BillingState = {
  creditsEnforced: boolean;
  paymentsEnabled: boolean;
  testMode: boolean;
  balance: number;
};

export async function getBillingState(): Promise<BillingState> {
  const owner = await readOwnerId();
  const enforced = creditsEnforced();
  return {
    creditsEnforced: enforced,
    paymentsEnabled: payuEnabled(),
    testMode: payuMode() === "test",
    balance: owner && enforced ? await creditBalance(owner) : 0,
  };
}

const newTxnId = customAlphabet("abcdefghijklmnopqrstuvwxyz0123456789", 20);

const checkoutSchema = z.object({
  kind: z.enum(["publish", "credits"]),
  siteId: z.string().min(1).max(40),
  packId: z.string().optional(),
  name: z.string().trim().min(1, "Enter your name.").max(60),
  email: z.email("That email doesn't look right.").max(254),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""))
    .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number.")),
});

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
  const { kind, siteId, packId, name, email, phone } = parsed.data;

  const owner = await ensureOwnerId();
  const site = await sites().getSite(siteId);
  if (!site || site.ownerId !== owner) return { ok: false, error: "Site not found." };

  let product: string;
  let amountPaise: number;
  let credits: number;
  if (kind === "publish") {
    if (!publishNeedsPayment() || site.paidAt) return { ok: false, error: "This site is already paid for." };
    if (!site.spec) return { ok: false, error: "Build the site before publishing." };
    product = `OpenDes publish: ${site.spec.name}`.slice(0, 100);
    amountPaise = PUBLISH.amountPaise;
    credits = PUBLISH.credits;
  } else {
    const pack = CREDIT_PACKS.find((p) => p.id === packId);
    if (!pack) return { ok: false, error: "Pick a credit pack." };
    product = `OpenDes ${pack.name}`;
    amountPaise = pack.amountPaise;
    credits = pack.credits;
  }

  const txnid = `od${newTxnId()}`;
  try {
    await billingStore().createOrder({ txnid, ownerId: owner, kind, siteId, product, amountPaise, credits, name, email, phone });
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
