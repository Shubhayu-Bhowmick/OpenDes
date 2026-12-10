import "server-only";
import { revalidateTag } from "next/cache";
import { payuAmount } from "@/lib/billing/plans";
import { publishDraft } from "@/lib/sites/publish";
import { billingStore, type Order } from "@/lib/store/billing";
import { sites } from "@/lib/store/sites";
import { responseHashValid, verifyPayment } from "./payu";

export type PayuOutcome =
  | { result: "paid"; order: Order; slug?: string }
  | { result: "failed" | "pending"; order: Order | null }
  | { result: "invalid" };

/*
  Handles a PayU post-back (from the browser return or the webhook).
  Safe to run more than once for the same transaction: only the first call
  that flips the order to paid grants credits and publishes.
*/
export async function handlePayuPostback(fields: Record<string, string>): Promise<PayuOutcome> {
  if (!responseHashValid(fields)) {
    console.warn("payu: rejected post-back with a bad hash");
    return { result: "invalid" };
  }
  const billing = billingStore();
  const order = await billing.getOrder(fields.txnid ?? "");
  if (!order) return { result: "invalid" };
  if (order.status === "paid") return { result: "paid", order };

  // The post-back says what happened; PayU's own API decides.
  const verified = await verifyPayment(order.txnid);
  if (verified.status === "pending") return { result: "pending", order };
  if (verified.status !== "success" || (verified.amount && Number(verified.amount) !== Number(payuAmount(order.amountPaise)))) {
    await billing.markFailed(order.txnid);
    return { result: "failed", order };
  }

  const first = await billing.markPaid(order.txnid, verified.payuId);
  if (!first) return { result: "paid", order };

  if (order.credits > 0) {
    await billing.grant(order.ownerId, order.credits, `order:${order.kind}`, `order:${order.txnid}`);
  }

  let slug: string | undefined;
  if (order.kind === "publish" && order.siteId) {
    await sites().markPaid(order.siteId);
    const published = await publishDraft(order.siteId);
    if (published.ok) {
      slug = published.slug;
      revalidateTag(`site:${slug}`, { expire: 0 });
    }
  }
  console.info("payu: order paid", { txnid: order.txnid, kind: order.kind });
  return { result: "paid", order, slug };
}

export async function formFields(request: Request): Promise<Record<string, string>> {
  const form = await request.formData();
  const fields: Record<string, string> = {};
  for (const [key, value] of form.entries()) if (typeof value === "string") fields[key] = value;
  return fields;
}
