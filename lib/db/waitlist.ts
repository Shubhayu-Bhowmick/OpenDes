import "server-only";
import { neon } from "@neondatabase/serverless";

/*
  Temporary: creates the table on first use. Replace with a Drizzle
  migration once the schema lands.
*/
let tableReady: Promise<unknown> | undefined;

export type AddResult = "saved" | "unavailable";

export type WaitlistEntry = {
  email: string;
  prompt?: string;
  language?: "en" | "hi" | "both";
};

export async function addToWaitlist(entry: WaitlistEntry): Promise<AddResult> {
  const url = process.env.DATABASE_URL;
  if (!url) return "unavailable";
  const sql = neon(url);

  tableReady ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS waitlist (
      id bigserial PRIMARY KEY,
      email text NOT NULL UNIQUE,
      created_at timestamptz NOT NULL DEFAULT now()
    )`;
    await sql`ALTER TABLE waitlist ADD COLUMN IF NOT EXISTS prompt text`;
    await sql`ALTER TABLE waitlist ADD COLUMN IF NOT EXISTS language text`;
  })();
  try {
    await tableReady;
  } catch (error) {
    tableReady = undefined;
    throw error;
  }

  const prompt = entry.prompt ?? null;
  const language = entry.language ?? null;
  await sql`
    INSERT INTO waitlist (email, prompt, language)
    VALUES (${entry.email}, ${prompt}, ${language})
    ON CONFLICT (email) DO UPDATE SET
      prompt = COALESCE(EXCLUDED.prompt, waitlist.prompt),
      language = COALESCE(EXCLUDED.language, waitlist.language)
  `;
  return "saved";
}
