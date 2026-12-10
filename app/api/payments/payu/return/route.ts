import { formFields, handlePayuPostback } from "@/lib/payments/fulfil";

/*
  PayU sends the customer's browser here (surl and furl) with a form POST.
  We verify, fulfil, then send them back to the builder with the outcome.
*/
export async function POST(request: Request) {
  let target = "/dashboard?payment=invalid";
  try {
    const outcome = await handlePayuPostback(await formFields(request));
    if (outcome.result !== "invalid" && outcome.order?.siteId) {
      target = `/build/${outcome.order.siteId}?payment=${outcome.result}`;
    }
  } catch (error) {
    console.error("payu return: failed", error instanceof Error ? error.message : error);
    target = "/dashboard?payment=error";
  }
  // 303 turns the POST into a GET, so the owner cookie (SameSite=Lax) is sent.
  return Response.redirect(new URL(target, request.url), 303);
}
