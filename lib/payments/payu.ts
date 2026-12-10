import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

/*
  PayU India, Hosted Checkout.

  1. Our server signs a payment request:
     sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT)
  2. The browser posts that form to PayU, the customer pays on PayU's page.
  3. PayU posts the result back to surl/furl (and to the webhook set in the
     PayU dashboard). We check the reverse hash:
     sha512([additional_charges|]SALT|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
  4. Before unlocking anything we ask PayU directly with verify_payment:
     sha512(key|verify_payment|txnid|SALT)

  Reference: docs.payu.in (Generate Hash, Verify Payment API).
*/

const ENDPOINTS = {
  test: { pay: "https://test.payu.in/_payment", verify: "https://test.payu.in/merchant/postservice.php?form=2" },
  production: { pay: "https://secure.payu.in/_payment", verify: "https://info.payu.in/merchant/postservice.php?form=2" },
} as const;

type Config = { key: string; salt: string; env: keyof typeof ENDPOINTS };

function config(): Config | null {
  const key = process.env.PAYU_MERCHANT_KEY?.trim();
  const salt = process.env.PAYU_MERCHANT_SALT?.trim();
  if (!key || !salt) return null;
  const env = process.env.PAYU_ENV?.trim() === "production" ? "production" : "test";
  return { key, salt, env };
}

export function payuEnabled() {
  return config() !== null;
}

export function payuMode(): "test" | "production" | null {
  return config()?.env ?? null;
}

const sha512 = (value: string) => createHash("sha512").update(value, "utf8").digest("hex");

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a.toLowerCase());
  const y = Buffer.from(b.toLowerCase());
  return x.length === y.length && timingSafeEqual(x, y);
}

export type PaymentRequest = {
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  phone: string;
  /** Our order kind, echoed back by PayU. */
  udf1: string;
  /** The site id for publish orders, else empty. */
  udf2: string;
  surl: string;
  furl: string;
};

/** The form the browser posts to PayU. */
export function buildPaymentForm(request: PaymentRequest): { action: string; fields: Record<string, string> } {
  const c = config();
  if (!c) throw new Error("PayU is not configured.");
  const { txnid, amount, productinfo, firstname, email, udf1, udf2 } = request;
  const hash = sha512(
    [c.key, txnid, amount, productinfo, firstname, email, udf1, udf2, "", "", "", "", "", "", "", "", c.salt].join("|"),
  );
  return {
    action: ENDPOINTS[c.env].pay,
    fields: { key: c.key, ...request, hash },
  };
}

/** Checks the hash PayU sends back to surl/furl and the webhook. */
export function responseHashValid(fields: Record<string, string>): boolean {
  const c = config();
  if (!c || !fields.hash) return false;
  if (fields.key && fields.key !== c.key) return false;
  const tail = [
    c.salt,
    fields.status ?? "",
    "", "", "", "", "",
    fields.udf5 ?? "", fields.udf4 ?? "", fields.udf3 ?? "", fields.udf2 ?? "", fields.udf1 ?? "",
    fields.email ?? "", fields.firstname ?? "", fields.productinfo ?? "", fields.amount ?? "", fields.txnid ?? "", c.key,
  ].join("|");
  const expected = sha512(fields.additional_charges ? `${fields.additional_charges}|${tail}` : tail);
  return safeEqual(expected, fields.hash);
}

export type Verified = { status: "success" | "failure" | "pending"; amount: string | null; payuId: string | null };

/** Asks PayU for the final status of a transaction. The only thing that unlocks a purchase. */
export async function verifyPayment(txnid: string): Promise<Verified> {
  const c = config();
  if (!c) throw new Error("PayU is not configured.");
  const body = new URLSearchParams({
    key: c.key,
    command: "verify_payment",
    var1: txnid,
    hash: sha512(`${c.key}|verify_payment|${txnid}|${c.salt}`),
  });
  const response = await fetch(ENDPOINTS[c.env].verify, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body,
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`PayU verify failed with ${response.status}`);
  const data = (await response.json()) as {
    transaction_details?: Record<string, { status?: string; amt?: string; transaction_amount?: string; mihpayid?: string }>;
  };
  const detail = data.transaction_details?.[txnid];
  const raw = detail?.status?.toLowerCase();
  const status = raw === "success" ? "success" : raw === "pending" || raw === "in progress" ? "pending" : "failure";
  return {
    status,
    amount: detail?.amt ?? detail?.transaction_amount ?? null,
    payuId: detail?.mihpayid ?? null,
  };
}
