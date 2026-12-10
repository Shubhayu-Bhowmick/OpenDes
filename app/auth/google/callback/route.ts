import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { decodeIdToken } from "arctic";
import { adoptAnonymousOwner } from "@/lib/auth/adopt";
import { OAUTH_COOKIES, authEnabled, google, safeNext, startSession } from "@/lib/auth/session";
import { userStore } from "@/lib/store/users";

type Claims = { sub?: string; email?: string; email_verified?: boolean; name?: string; picture?: string };

/** Google sends people back here. Checks state, swaps the code, signs them in. */
export async function GET(request: NextRequest) {
  const jar = await cookies();
  const params = request.nextUrl.searchParams;
  const savedState = jar.get(OAUTH_COOKIES.state)?.value;
  const verifier = jar.get(OAUTH_COOKIES.verifier)?.value;
  const next = safeNext(jar.get(OAUTH_COOKIES.next)?.value);
  for (const name of Object.values(OAUTH_COOKIES)) jar.delete(name);

  const back = (error: string) =>
    NextResponse.redirect(new URL(`/sign-in?error=${error}&next=${encodeURIComponent(next)}`, request.url));

  if (!authEnabled()) return NextResponse.redirect(new URL("/", request.url));
  if (params.get("error")) return back("cancelled");
  const code = params.get("code");
  const state = params.get("state");
  if (!code || !state || !savedState || !verifier || state !== savedState) return back("expired");

  let claims: Claims;
  try {
    const tokens = await google(request.nextUrl.origin).validateAuthorizationCode(code, verifier);
    // The ID token comes straight from Google's token endpoint over TLS, so its claims can be trusted.
    claims = decodeIdToken(tokens.idToken()) as Claims;
  } catch (error) {
    console.error("auth: Google sign-in failed", error instanceof Error ? error.message : error);
    return back("google");
  }
  if (!claims.sub || !claims.email || claims.email_verified === false) return back("email");

  try {
    const user = await userStore().upsertGoogleUser({
      sub: claims.sub,
      email: claims.email,
      name: claims.name ?? claims.email.split("@")[0],
      picture: claims.picture ?? null,
    });
    await startSession(user.id);
    await adoptAnonymousOwner(user.id);
  } catch (error) {
    console.error("auth: could not start a session", error instanceof Error ? error.message : error);
    return back("server");
  }
  return NextResponse.redirect(new URL(next, request.url));
}
