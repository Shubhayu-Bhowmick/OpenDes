import { NextResponse, type NextRequest } from "next/server";

/*
  A quick check before the dashboard and builder render: no session cookie
  means sign in first. It only looks for the cookie; the pages, actions and
  the generate route still check the session itself.
*/

export function proxy(request: NextRequest) {
  const signInOn = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  if (!signInOn || request.cookies.has("od_session")) return NextResponse.next();
  const url = new URL("/sign-in", request.url);
  url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/dashboard/:path*", "/build/:path*"],
};
