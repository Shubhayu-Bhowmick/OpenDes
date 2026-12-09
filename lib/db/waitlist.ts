import "server-only";
import { neon } from "@neondatabase/serverless";

// Temporary: creates the table on first use. Replace with a Drizzle migration
// when the database layer is set up.
let tableReady: Promise<unknown> | undefined;

export type AddResult = "saved" | "unavailable";

export async function addToWaitlist(email: string): Promise<AddResult> {
  const url = process.env.DATABASE_URL;
  if (!url) return "unavailable";

  const sql = neon(url);

  tableReady ??= sql`
    CREATE TABLE IF NOT EXISTS waitlist (
      id bigserial PRIMARY KEY,
      email text NOT NULL UNIQUE,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  try {
    await tableReady;
  } catch (error) {
    tableReady = undefined;
    throw error;
  }

  await sql`
    INSERT INTO waitlist (email) VALUES (${email})
    ON CONFLICT (email) DO NOTHING
  `;
  return "saved";
}
