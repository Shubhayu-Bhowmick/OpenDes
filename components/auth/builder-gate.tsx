import { redirect } from "next/navigation";
import { canBuild } from "@/lib/auth/access";
import { authEnabled, currentUser } from "@/lib/auth/session";

/**
 * Sends signed-in people who can't use the builder yet (waitlist mode, not
 * on the team list) to /not-yet. Renders nothing; sits behind Suspense.
 */
export async function BuilderGate() {
  if (!authEnabled()) return null;
  const user = await currentUser();
  if (user && !canBuild(user)) redirect("/not-yet");
  return null;
}
