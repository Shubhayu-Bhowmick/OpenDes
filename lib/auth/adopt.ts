import "server-only";
import { cookies } from "next/headers";
import { billingStore } from "@/lib/store/billing";
import { sites } from "@/lib/store/sites";
import { ANON_COOKIE, readAnonymousOwnerId } from "@/lib/owner";

/**
 * After signing in, moves sites and credits made under the anonymous owner
 * cookie (from before sign-in existed) to the account, then drops the cookie.
 */
export async function adoptAnonymousOwner(userId: string) {
  const anon = await readAnonymousOwnerId();
  if (!anon || anon === userId) return;
  try {
    const moved = await sites().adoptOwner(anon, userId);
    await billingStore().adoptOwner(anon, userId);
    if (moved) console.info(`auth: moved ${moved} site(s) to the signed-in account`);
    (await cookies()).delete(ANON_COOKIE);
  } catch (error) {
    // Not worth failing sign-in over: the cookie stays, so it's tried again next time.
    console.error("auth: could not move anonymous sites", error instanceof Error ? error.message : error);
  }
}
