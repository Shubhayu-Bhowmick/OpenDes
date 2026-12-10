import "server-only";
import { neon } from "@neondatabase/serverless";

/*
  Waitlist signups. Neon Postgres when DATABASE_URL is set (the table is
  created on first use); otherwise, in development only, an in-memory list
  so the form can be tried locally. Read them with the export route:
  GET /api/admin/waitlist with "Authorization: Bearer $ADMIN_TOKEN".
*/

export type AddResult = "saved" | "unavailable";

export type WaitlistEntry = {
  email: string;
  prompt?: string;
  language?: "en" | "hi" | "both";
  country?: string;
  source?: string;
};

export type WaitlistRow = WaitlistEntry & { createdAt: string };

let tableReady: Promise<unknown> | undefined;

function db() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const sql = neon(url);
  tableReady ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS waitlist (
      id bigserial PRIMARY KEY,
      email text NOT NULL UNIQUE,
      created_at timestamptz NOT NULL DEFAULT now()
    )`;
    await sql`ALTER TABLE waitlist ADD COLUMN IF NOT EXISTS prompt text`;
    await sql`ALTER TABLE waitlist ADD COLUMN IF NOT EXISTS language text`;
    await sql`ALTER TABLE waitlist ADD COLUMN IF NOT EXISTS country text`;
    await sql`ALTER TABLE waitlist ADD COLUMN IF NOT EXISTS source text`;
  })().catch((error) => {
    tableReady = undefined;
    throw error;
  });
  return { sql, ready: tableReady };
}

// Development only: lost on restart.
const memory = ((globalThis as { __opendesWaitlist?: Map<string, WaitlistRow> }).__opendesWaitlist ??= new Map());
const memoryAllowed = () => process.env.NODE_ENV !== "production" || process.env.OPENDES_ALLOW_MEMORY_STORE === "1";

export async function addToWaitlist(entry: WaitlistEntry): Promise<AddResult> {
  const conn = db();
  if (!conn) {
    if (!memoryAllowed()) return "unavailable";
    const old = memory.get(entry.email);
    memory.set(entry.email, {
      ...old,
      ...Object.fromEntries(Object.entries(entry).filter(([, v]) => v !== undefined)),
      email: entry.email,
      createdAt: old?.createdAt ?? new Date().toISOString(),
    });
    console.warn("waitlist: DATABASE_URL not set, kept in memory only");
    return "saved";
  }
  await conn.ready;
  await conn.sql`
    INSERT INTO waitlist (email, prompt, language, country, source)
    VALUES (${entry.email}, ${entry.prompt ?? null}, ${entry.language ?? null}, ${entry.country ?? null}, ${entry.source ?? null})
    ON CONFLICT (email) DO UPDATE SET
      prompt = COALESCE(EXCLUDED.prompt, waitlist.prompt),
      language = COALESCE(EXCLUDED.language, waitlist.language),
      country = COALESCE(waitlist.country, EXCLUDED.country),
      source = COALESCE(waitlist.source, EXCLUDED.source)
  `;
  return "saved";
}

/** Everyone on the list, newest first. */
export async function listWaitlist(): Promise<WaitlistRow[]> {
  const conn = db();
  if (!conn) return [...memory.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  await conn.ready;
  const rows = await conn.sql`
    SELECT email, prompt, language, country, source, created_at FROM waitlist ORDER BY created_at DESC
  `;
  return rows.map((r) => ({
    email: String(r.email),
    prompt: r.prompt ?? undefined,
    language: r.language ?? undefined,
    country: r.country ?? undefined,
    source: r.source ?? undefined,
    createdAt: new Date(r.created_at as string).toISOString(),
  }));
}
