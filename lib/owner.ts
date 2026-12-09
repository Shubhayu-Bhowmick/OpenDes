import "server-only";
import { cookies } from "next/headers";
import { nanoid } from "nanoid";

/*
  Until sign-in exists, sites belong to an anonymous owner id kept in an
  httpOnly cookie. Whoever has the cookie can edit the site. Replace with real
  accounts before launch; sites can be moved to a user by owner id.
*/

const COOKIE = "od_owner";
const ONE_YEAR = 60 * 60 * 24 * 365;

export async function readOwnerId(): Promise<string | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  return value && /^[A-Za-z0-9_-]{16,64}$/.test(value) ? value : null;
}

/** Only call from a Server Action or Route Handler: it may set a cookie. */
export async function ensureOwnerId(): Promise<string> {
  const existing = await readOwnerId();
  if (existing) return existing;
  const id = nanoid(24);
  (await cookies()).set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR,
  });
  return id;
}
