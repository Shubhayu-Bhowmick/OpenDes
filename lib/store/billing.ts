import "server-only";
import { neon } from "@neondatabase/serverless";

/*
  Credits and orders.

  Credits are a ledger: every grant or spend is a row, the balance is the sum.
  A row with a `ref` can only exist once, which makes grants idempotent
  (a repeated PayU callback can't add credits twice).

  Orders are created before the customer goes to PayU and marked paid only
  after verify_payment confirms it.
*/

export type OrderKind = "credits";
export type OrderStatus = "created" | "paid" | "failed";

export type Order = {
  txnid: string;
  ownerId: string;
  kind: OrderKind;
  siteId: string | null;
  product: string;
  amountPaise: number;
  credits: number;
  status: OrderStatus;
  payuId: string | null;
};

interface BillingStore {
  balance(ownerId: string): Promise<number>;
  /** Adds credits once per ref. Returns false if that ref was already granted. */
  grant(ownerId: string, credits: number, reason: string, ref: string): Promise<boolean>;
  /** Takes credits only if the balance covers it. */
  spend(ownerId: string, credits: number, reason: string): Promise<boolean>;
  createOrder(
    order: Omit<Order, "status" | "payuId"> & {
      name: string;
      email: string;
      phone: string;
      /** Currency and price the customer saw; amountPaise is what PayU charges. */
      currency: string;
      displayPrice: number;
    },
  ): Promise<void>;
  getOrder(txnid: string): Promise<Order | null>;
  /** Marks an order paid. Returns true only for the call that changed it. */
  markPaid(txnid: string, payuId: string | null): Promise<boolean>;
  markFailed(txnid: string): Promise<void>;
  /**
   * Moves credits and orders from one owner to another. The account keeps a
   * single welcome grant: the old owner's becomes the account's if it had none.
   */
  adoptOwner(from: string, to: string): Promise<void>;
}

function neonBilling(url: string): BillingStore {
  const sql = neon(url);
  let ready: Promise<void> | undefined;
  const ensure = () => {
    ready ??= (async () => {
      await sql`CREATE TABLE IF NOT EXISTS credit_ledger (
        id bigserial PRIMARY KEY,
        owner_id text NOT NULL,
        delta integer NOT NULL,
        reason text NOT NULL,
        ref text UNIQUE,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS credit_ledger_owner_idx ON credit_ledger (owner_id)`;
      await sql`CREATE TABLE IF NOT EXISTS orders (
        txnid text PRIMARY KEY,
        owner_id text NOT NULL,
        kind text NOT NULL,
        site_id text,
        product text NOT NULL,
        amount_paise integer NOT NULL,
        credits integer NOT NULL DEFAULT 0,
        status text NOT NULL DEFAULT 'created',
        payu_id text,
        name text NOT NULL,
        email text NOT NULL,
        phone text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        paid_at timestamptz
      )`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'INR'`;
      await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS display_price integer`;
    })().catch((error) => {
      ready = undefined;
      throw error;
    });
    return ready;
  };

  const toOrder = (r: Record<string, unknown>): Order => ({
    txnid: r.txnid as string,
    ownerId: r.owner_id as string,
    kind: r.kind as OrderKind,
    siteId: (r.site_id as string) ?? null,
    product: r.product as string,
    amountPaise: Number(r.amount_paise),
    credits: Number(r.credits),
    status: r.status as OrderStatus,
    payuId: (r.payu_id as string) ?? null,
  });

  return {
    async balance(ownerId) {
      await ensure();
      const rows = await sql`SELECT COALESCE(SUM(delta), 0)::int AS balance FROM credit_ledger WHERE owner_id = ${ownerId}`;
      return Number(rows[0]?.balance ?? 0);
    },
    async grant(ownerId, credits, reason, ref) {
      await ensure();
      const rows = await sql`
        INSERT INTO credit_ledger (owner_id, delta, reason, ref) VALUES (${ownerId}, ${credits}, ${reason}, ${ref})
        ON CONFLICT (ref) DO NOTHING RETURNING id`;
      return rows.length > 0;
    },
    async spend(ownerId, credits, reason) {
      await ensure();
      const rows = await sql`
        INSERT INTO credit_ledger (owner_id, delta, reason)
        SELECT ${ownerId}, ${-credits}, ${reason}
        WHERE (SELECT COALESCE(SUM(delta), 0) FROM credit_ledger WHERE owner_id = ${ownerId}) >= ${credits}
        RETURNING id`;
      return rows.length > 0;
    },
    async createOrder(o) {
      await ensure();
      await sql`
        INSERT INTO orders (txnid, owner_id, kind, site_id, product, amount_paise, credits, name, email, phone, currency, display_price)
        VALUES (${o.txnid}, ${o.ownerId}, ${o.kind}, ${o.siteId}, ${o.product}, ${o.amountPaise}, ${o.credits}, ${o.name}, ${o.email}, ${o.phone}, ${o.currency}, ${o.displayPrice})`;
    },
    async getOrder(txnid) {
      await ensure();
      const rows = await sql`SELECT * FROM orders WHERE txnid = ${txnid}`;
      return rows[0] ? toOrder(rows[0]) : null;
    },
    async markPaid(txnid, payuId) {
      await ensure();
      const rows = await sql`
        UPDATE orders SET status = 'paid', payu_id = ${payuId}, paid_at = now()
        WHERE txnid = ${txnid} AND status <> 'paid' RETURNING txnid`;
      return rows.length > 0;
    },
    async markFailed(txnid) {
      await ensure();
      await sql`UPDATE orders SET status = 'failed' WHERE txnid = ${txnid} AND status = 'created'`;
    },
    async adoptOwner(from, to) {
      await ensure();
      const welcome = `welcome:${to}`;
      await sql.transaction([
        sql`DELETE FROM credit_ledger WHERE owner_id = ${from} AND reason = 'welcome'
            AND EXISTS (SELECT 1 FROM credit_ledger WHERE ref = ${welcome})`,
        sql`UPDATE credit_ledger SET ref = ${welcome} WHERE owner_id = ${from} AND reason = 'welcome'`,
        sql`UPDATE credit_ledger SET owner_id = ${to} WHERE owner_id = ${from}`,
        sql`UPDATE orders SET owner_id = ${to} WHERE owner_id = ${from}`,
      ]);
    },
  };
}

type MemoryBilling = {
  ledger: { ownerId: string; delta: number; reason: string; ref?: string }[];
  orders: Map<string, Order>;
};

function memoryBilling(): BillingStore {
  const g = globalThis as typeof globalThis & { __opendesBilling?: MemoryBilling };
  g.__opendesBilling ??= { ledger: [], orders: new Map() };
  const db = g.__opendesBilling;
  const sum = (ownerId: string) => db.ledger.filter((r) => r.ownerId === ownerId).reduce((a, r) => a + r.delta, 0);
  return {
    async balance(ownerId) {
      return sum(ownerId);
    },
    async grant(ownerId, credits, reason, ref) {
      if (db.ledger.some((r) => r.ref === ref)) return false;
      db.ledger.push({ ownerId, delta: credits, reason, ref });
      return true;
    },
    async spend(ownerId, credits, reason) {
      if (sum(ownerId) < credits) return false;
      db.ledger.push({ ownerId, delta: -credits, reason });
      return true;
    },
    async createOrder(o) {
      db.orders.set(o.txnid, {
        txnid: o.txnid, ownerId: o.ownerId, kind: o.kind, siteId: o.siteId, product: o.product,
        amountPaise: o.amountPaise, credits: o.credits, status: "created", payuId: null,
      });
    },
    async getOrder(txnid) {
      const order = db.orders.get(txnid);
      return order ? { ...order } : null;
    },
    async markPaid(txnid, payuId) {
      const order = db.orders.get(txnid);
      if (!order || order.status === "paid") return false;
      Object.assign(order, { status: "paid", payuId });
      return true;
    },
    async markFailed(txnid) {
      const order = db.orders.get(txnid);
      if (order && order.status === "created") order.status = "failed";
    },
    async adoptOwner(from, to) {
      const welcome = `welcome:${to}`;
      const hasWelcome = db.ledger.some((r) => r.ref === welcome);
      db.ledger = db.ledger.filter((r) => !(r.ownerId === from && r.reason === "welcome" && hasWelcome));
      for (const r of db.ledger) {
        if (r.ownerId !== from) continue;
        if (r.reason === "welcome") r.ref = welcome;
        r.ownerId = to;
      }
      for (const o of db.orders.values()) if (o.ownerId === from) o.ownerId = to;
    },
  };
}

let store: BillingStore | undefined;

export function billingStore(): BillingStore {
  if (store) return store;
  const url = process.env.DATABASE_URL;
  if (url) store = neonBilling(url);
  else if (process.env.NODE_ENV === "production" && !process.env.OPENDES_ALLOW_MEMORY_STORE) {
    throw new Error("DATABASE_URL is not set. The in-memory store only runs in development.");
  } else store = memoryBilling();
  return store;
}
