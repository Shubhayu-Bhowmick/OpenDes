import "server-only";
import { payuEnabled } from "@/lib/payments/payu";
import { billingStore } from "@/lib/store/billing";
import { CREDIT_COST, WELCOME_CREDITS } from "./plans";

/*
  Credits are charged when PayU is configured, and always in production
  (so AI costs are capped even before payments are set up). In local
  development without PayU keys, everything is free.
  Publishing on an OpenDes address is always free.
*/

export function creditsEnforced() {
  // The free beta has a daily allowance instead of credits (lib/store/usage.ts).
  if (process.env.OPENDES_BETA === "1") return false;
  return payuEnabled() || process.env.NODE_ENV === "production";
}

/** Balance, granting the one-time welcome credits on first look. */
export async function creditBalance(ownerId: string): Promise<number> {
  const store = billingStore();
  await store.grant(ownerId, WELCOME_CREDITS, "welcome", `welcome:${ownerId}`);
  return store.balance(ownerId);
}

export type SpendResult = { ok: true; charged: number } | { ok: false; needed: number; balance: number };

export async function spendCredits(ownerId: string, action: keyof typeof CREDIT_COST): Promise<SpendResult> {
  if (!creditsEnforced()) return { ok: true, charged: 0 };
  const cost = CREDIT_COST[action];
  const balance = await creditBalance(ownerId);
  if (balance < cost) return { ok: false, needed: cost, balance };
  const ok = await billingStore().spend(ownerId, cost, action);
  return ok ? { ok: true, charged: cost } : { ok: false, needed: cost, balance };
}

/** Gives credits back when a generation fails. */
export async function refundCredits(ownerId: string, credits: number, ref: string) {
  if (credits > 0) await billingStore().grant(ownerId, credits, "refund", ref);
}
