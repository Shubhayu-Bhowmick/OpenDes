import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { generateCodeVerifier, generateState } from "arctic";
import { OAUTH_COOKIES, authEnabled, cookieBase, google, safeNext } from "@/lib/auth/session";

/** Starts "Continue with Google": remembers state, PKCE verifier and where to go after. */
export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  if (!authEnabled()) return NextResponse.redirect(new URL(next, request.url));

  const state = generateState();
  const verifier = generateCodeVerifier();
  const url = google(request.nextUrl.origin).createAuthorizationURL(state, verifier, ["openid", "profile", "email"]);
  url.searchParams.set("prompt", "select_account");

  const jar = await cookies();
  const short = { ...cookieBase, maxAge: 60 * 10 };
  jar.set(OAUTH_COOKIES.state, state, short);
  jar.set(OAUTH_COOKIES.verifier, verifier, short);
  jar.set(OAUTH_COOKIES.next, next, short);
  return NextResponse.redirect(url);
}
