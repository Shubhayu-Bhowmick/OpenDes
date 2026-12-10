import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { Google } from "arctic";
import { userStore, type User } from "@/lib/store/users";

/*
  Sign in with Google (OAuth 2.0 with PKCE, via arctic) and our own sessions.

  The session cookie holds a random token; the database keeps only its
  SHA-256. Sessions last 30 days. Sign-in is switched on by setting
  GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET. Without them (local development)
  the app falls back to an anonymous owner cookie, as before.
*/

export const SESSION_COOKIE = "od_session";
export const OAUTH_COOKIES = { state: "od_oauth_state", verifier: "od_oauth_verifier", next: "od_oauth_next" } as const;
const SESSION_DAYS = 30;

export function authEnabled() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

/** Google client for this deployment. The callback URL must be registered in Google Cloud. */
export function google(origin: string) {
  const base = (process.env.OPENDES_PUBLIC_URL || origin).replace(/\/$/, "");
  return new Google(process.env.GOOGLE_CLIENT_ID!, process.env.GOOGLE_CLIENT_SECRET!, `${base}/auth/google/callback`);
}

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Only a same-site path is allowed as the place to go after signing in. */
export function safeNext(value: string | null | undefined, fallback = "/dashboard") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}

export const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

/** Starts a session for this user and sets the cookie. Route Handlers and Server Actions only. */
export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await userStore().createSession(hash(token), userId, expiresAt);
  (await cookies()).set(SESSION_COOKIE, token, { ...cookieBase, expires: expiresAt });
}

/** The signed-in user, read once per request. */
export const currentUser = cache(async (): Promise<User | null> => {
  if (!authEnabled()) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  try {
    return await userStore().sessionUser(hash(token));
  } catch (error) {
    console.error("auth: could not read the session", error instanceof Error ? error.message : error);
    return null;
  }
});

/** Ends the session and clears the cookie. Route Handlers and Server Actions only. */
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await userStore().deleteSession(hash(token)).catch(() => {});
  jar.delete(SESSION_COOKIE);
}
