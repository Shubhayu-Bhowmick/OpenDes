import "server-only";
import { neon } from "@neondatabase/serverless";
import { nanoid } from "nanoid";

/*
  Accounts and sign-in sessions.

  A user is one Google account (google_sub is Google's stable id for it).
  A session row is keyed by the SHA-256 of the cookie's token, so a leaked
  database can't be used to sign in. The user id is also the owner id that
  sites, credits and the beta allowance are stored under.
*/

export type User = {
  id: string;
  email: string;
  name: string;
  picture: string | null;
};

export type GoogleProfile = { sub: string; email: string; name: string; picture: string | null };

interface UserStore {
  /** Finds the user for this Google account, creating or refreshing it. */
  upsertGoogleUser(profile: GoogleProfile): Promise<User>;
  createSession(tokenHash: string, userId: string, expiresAt: Date): Promise<void>;
  /** The signed-in user for a session, or null if it's unknown or expired. */
  sessionUser(tokenHash: string): Promise<User | null>;
  deleteSession(tokenHash: string): Promise<void>;
}

function neonUsers(url: string): UserStore {
  const sql = neon(url);
  let ready: Promise<void> | undefined;
  const ensure = () =>
    (ready ??= (async () => {
      await sql`CREATE TABLE IF NOT EXISTS users (
        id text PRIMARY KEY,
        google_sub text UNIQUE NOT NULL,
        email text NOT NULL,
        name text NOT NULL DEFAULT '',
        picture text,
        created_at timestamptz NOT NULL DEFAULT now(),
        last_sign_in_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE TABLE IF NOT EXISTS sessions (
        id text PRIMARY KEY,
        user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        expires_at timestamptz NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id)`;
    })().catch((e) => {
      ready = undefined;
      throw e;
    }));
  const toUser = (r: Record<string, unknown>): User => ({
    id: r.id as string,
    email: r.email as string,
    name: r.name as string,
    picture: (r.picture as string | null) ?? null,
  });
  return {
    async upsertGoogleUser(p) {
      await ensure();
      const rows = await sql`
        INSERT INTO users (id, google_sub, email, name, picture)
        VALUES (${nanoid(24)}, ${p.sub}, ${p.email}, ${p.name}, ${p.picture})
        ON CONFLICT (google_sub) DO UPDATE
          SET email = EXCLUDED.email, name = EXCLUDED.name, picture = EXCLUDED.picture, last_sign_in_at = now()
        RETURNING id, email, name, picture`;
      return toUser(rows[0]);
    },
    async createSession(tokenHash, userId, expiresAt) {
      await ensure();
      await sql`INSERT INTO sessions (id, user_id, expires_at) VALUES (${tokenHash}, ${userId}, ${expiresAt.toISOString()})`;
      // Tidy up this person's expired sessions while we're here.
      await sql`DELETE FROM sessions WHERE user_id = ${userId} AND expires_at < now()`;
    },
    async sessionUser(tokenHash) {
      await ensure();
      const rows = await sql`
        SELECT u.id, u.email, u.name, u.picture FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.id = ${tokenHash} AND s.expires_at > now()`;
      return rows.length ? toUser(rows[0]) : null;
    },
    async deleteSession(tokenHash) {
      await ensure();
      await sql`DELETE FROM sessions WHERE id = ${tokenHash}`;
    },
  };
}

type MemoryUsers = {
  users: Map<string, User & { sub: string }>;
  sessions: Map<string, { userId: string; expiresAt: number }>;
};

function memoryUsers(): UserStore {
  const g = globalThis as typeof globalThis & { __opendesUsers?: MemoryUsers };
  g.__opendesUsers ??= { users: new Map(), sessions: new Map() };
  const db = g.__opendesUsers;
  const plain = ({ id, email, name, picture }: User): User => ({ id, email, name, picture });
  return {
    async upsertGoogleUser(p) {
      const found = [...db.users.values()].find((u) => u.sub === p.sub);
      if (found) {
        Object.assign(found, { email: p.email, name: p.name, picture: p.picture });
        return plain(found);
      }
      const user = { id: nanoid(24), sub: p.sub, email: p.email, name: p.name, picture: p.picture };
      db.users.set(user.id, user);
      return plain(user);
    },
    async createSession(tokenHash, userId, expiresAt) {
      db.sessions.set(tokenHash, { userId, expiresAt: expiresAt.getTime() });
    },
    async sessionUser(tokenHash) {
      const s = db.sessions.get(tokenHash);
      if (!s || s.expiresAt <= Date.now()) return null;
      const user = db.users.get(s.userId);
      return user ? plain(user) : null;
    },
    async deleteSession(tokenHash) {
      db.sessions.delete(tokenHash);
    },
  };
}

let store: UserStore | undefined;

export function userStore(): UserStore {
  if (store) return store;
  const url = process.env.DATABASE_URL;
  if (url) store = neonUsers(url);
  else if (process.env.NODE_ENV === "production" && !process.env.OPENDES_ALLOW_MEMORY_STORE) {
    throw new Error("DATABASE_URL is not set. The in-memory store only runs in development.");
  } else store = memoryUsers();
  return store;
}
