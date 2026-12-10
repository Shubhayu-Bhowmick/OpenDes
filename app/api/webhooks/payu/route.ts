import { formFields, handlePayuPostback } from "@/lib/payments/fulfil";

/*
  PayU's server-to-server webhook. Set this URL for successful and failed
  payments in the PayU dashboard. It covers customers who close the tab
  before PayU sends them back. Same checks as the browser return.
*/
export async function POST(request: Request) {
  try {
    const outcome = await handlePayuPostback(await formFields(request));
    if (outcome.result === "invalid") return new Response("invalid", { status: 400 });
    return new Response("ok");
  } catch (error) {
    console.error("payu webhook: failed", error instanceof Error ? error.message : error);
    // A 5xx asks PayU to retry later.
    return new Response("error", { status: 500 });
  }
}
