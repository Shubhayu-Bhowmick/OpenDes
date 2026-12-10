import "server-only";
import { cookies } from "next/headers";
import { nanoid } from "nanoid";
import { authEnabled, currentUser } from "@/lib/auth/session";

/*
  Who owns sites, credits and the beta allowance.

  With Google sign-in configured (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET),
  the owner is the signed-in user, and someone signed out has no owner id.
  Without it (local development), an anonymous id in an httpOnly cookie is the
  owner, as before sign-in existed. Signing in moves anything made under that
  cookie to the account (lib/auth/adopt.ts).
*/

export const ANON_COOKIE = "od_owner";
const ONE_YEAR = 60 * 60 * 24 * 365;

export async function readAnonymousOwnerId(): Promise<string | null> {
  const value = (await cookies()).get(ANON_COOKIE)?.value;
  return value && /^[A-Za-z0-9_-]{16,64}$/.test(value) ? value : null;
}

export async function readOwnerId(): Promise<string | null> {
  if (authEnabled()) return (await currentUser())?.id ?? null;
  return readAnonymousOwnerId();
}

/**
 * The owner id, creating the anonymous one if sign-in is off. Null means the
 * person has to sign in first. Only call from a Server Action or Route
 * Handler: it may set a cookie.
 */
export async function ensureOwnerId(): Promise<string | null> {
  if (authEnabled()) return (await currentUser())?.id ?? null;
  const existing = await readAnonymousOwnerId();
  if (existing) return existing;
  const id = nanoid(24);
  (await cookies()).set(ANON_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR,
  });
  return id;
}
