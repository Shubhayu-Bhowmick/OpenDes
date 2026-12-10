import "server-only";
import { neon } from "@neondatabase/serverless";

/*
  Daily allowances for the free beta: how many new designs and changes each
  person has used today (India time, so the count resets at midnight IST).
  Taking a unit is atomic, so two tabs can't overshoot the limit.
*/

export type UsageKind = "design" | "change";

interface UsageStore {
  /** Takes one unit if today's count is under the limit. Returns the new count, or null if at the limit. */
  take(ownerId: string, kind: UsageKind, limit: number): Promise<number | null>;
  /** Gives one unit back (after a failed generation). */
  giveBack(ownerId: string, kind: UsageKind): Promise<void>;
  used(ownerId: string): Promise<Record<UsageKind, number>>;
}

/** Today's date in India, as YYYY-MM-DD. */
export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function neonUsage(url: string): UsageStore {
  const sql = neon(url);
  let ready: Promise<unknown> | undefined;
  const ensure = () =>
    (ready ??= sql`CREATE TABLE IF NOT EXISTS beta_usage (
      owner_id text NOT NULL,
      day date NOT NULL,
      kind text NOT NULL,
      count integer NOT NULL DEFAULT 0,
      PRIMARY KEY (owner_id, day, kind)
    )`.catch((e) => {
      ready = undefined;
      throw e;
    }));
  return {
    async take(ownerId, kind, limit) {
      await ensure();
      const day = today();
      await sql`INSERT INTO beta_usage (owner_id, day, kind, count) VALUES (${ownerId}, ${day}, ${kind}, 0) ON CONFLICT DO NOTHING`;
      const rows = await sql`
        UPDATE beta_usage SET count = count + 1
        WHERE owner_id = ${ownerId} AND day = ${day} AND kind = ${kind} AND count < ${limit}
        RETURNING count`;
      return rows.length ? Number(rows[0].count) : null;
    },
    async giveBack(ownerId, kind) {
      await ensure();
      await sql`UPDATE beta_usage SET count = GREATEST(count - 1, 0) WHERE owner_id = ${ownerId} AND day = ${today()} AND kind = ${kind}`;
    },
    async used(ownerId) {
      await ensure();
      const rows = await sql`SELECT kind, count FROM beta_usage WHERE owner_id = ${ownerId} AND day = ${today()}`;
      const out: Record<UsageKind, number> = { design: 0, change: 0 };
      for (const r of rows) out[r.kind as UsageKind] = Number(r.count);
      return out;
    },
  };
}

function memoryUsage(): UsageStore {
  const counts = ((globalThis as { __opendesUsage?: Map<string, number> }).__opendesUsage ??= new Map());
  const key = (o: string, k: UsageKind) => `${o}|${today()}|${k}`;
  return {
    async take(ownerId, kind, limit) {
      const n = counts.get(key(ownerId, kind)) ?? 0;
      if (n >= limit) return null;
      counts.set(key(ownerId, kind), n + 1);
      return n + 1;
    },
    async giveBack(ownerId, kind) {
      const n = counts.get(key(ownerId, kind)) ?? 0;
      counts.set(key(ownerId, kind), Math.max(0, n - 1));
    },
    async used(ownerId) {
      return { design: counts.get(key(ownerId, "design")) ?? 0, change: counts.get(key(ownerId, "change")) ?? 0 };
    },
  };
}

let store: UsageStore | undefined;

export function usageStore(): UsageStore {
  if (store) return store;
  const url = process.env.DATABASE_URL;
  if (url) store = neonUsage(url);
  else if (process.env.NODE_ENV === "production" && !process.env.OPENDES_ALLOW_MEMORY_STORE) {
    throw new Error("DATABASE_URL is not set. The in-memory store only runs in development.");
  } else store = memoryUsage();
  return store;
}

/** Today's free-beta limits per person. */
export function betaLimits(): Record<UsageKind, number> {
  const n = (name: string, fallback: number) => {
    const v = Number(process.env[name]);
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : fallback;
  };
  return { design: n("OPENDES_BETA_DAILY_DESIGNS", 3), change: n("OPENDES_BETA_DAILY_CHANGES", 30) };
}

/** What a visitor sees once today's free designs are gone. */
export function betaDesignsUsedUp(limit: number) {
  return `You've used today's ${limit} free ${limit === 1 ? "design" : "designs"}. Changes to your sites still work, and new designs reset at midnight IST.`;
}
