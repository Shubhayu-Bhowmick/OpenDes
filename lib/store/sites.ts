import "server-only";
import { neon } from "@neondatabase/serverless";
import { nanoid } from "nanoid";
import type { SiteSpec } from "@/lib/spec/schema";

/*
  Sites and their chat history.
  Neon Postgres when DATABASE_URL is set. Otherwise an in-memory store, which
  is fine for local development but loses everything on restart and does not
  work across serverless instances, so it refuses to run in production.

  Tables are created on first use for now; move to Drizzle migrations later.
*/

export type Language = SiteSpec["language"];

export type Site = {
  id: string;
  ownerId: string;
  name: string;
  language: Language;
  slug: string | null;
  spec: SiteSpec | null;
  publishedSpec: SiteSpec | null;
  publishedAt: string | null;
  /** Set once the one-time publish fee is paid. */
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SiteSummary = Pick<Site, "id" | "name" | "slug" | "publishedAt" | "updatedAt"> & {
  theme: string | null;
};

export type Message = { role: "user" | "assistant"; content: string };

interface Store {
  createSite(ownerId: string, firstMessage: string, language: Language): Promise<string>;
  getSite(id: string): Promise<Site | null>;
  listSites(ownerId: string): Promise<SiteSummary[]>;
  saveSpec(id: string, spec: SiteSpec): Promise<void>;
  addMessage(siteId: string, message: Message): Promise<void>;
  getMessages(siteId: string): Promise<Message[]>;
  publish(id: string, slug: string): Promise<void>;
  markPaid(id: string): Promise<void>;
  getPublished(slug: string): Promise<SiteSpec | null>;
  slugOwner(slug: string): Promise<string | null>;
}

/* ---------- Neon ---------- */

function neonStore(url: string): Store {
  const sql = neon(url);
  let ready: Promise<void> | undefined;

  const ensure = () => {
    ready ??= (async () => {
      await sql`CREATE TABLE IF NOT EXISTS sites (
        id text PRIMARY KEY,
        owner_id text NOT NULL,
        name text NOT NULL DEFAULT '',
        language text NOT NULL DEFAULT 'en',
        slug text UNIQUE,
        spec jsonb,
        published_spec jsonb,
        published_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sites_owner_idx ON sites (owner_id, updated_at DESC)`;
      await sql`ALTER TABLE sites ADD COLUMN IF NOT EXISTS paid_at timestamptz`;
      await sql`CREATE TABLE IF NOT EXISTS site_messages (
        id bigserial PRIMARY KEY,
        site_id text NOT NULL REFERENCES sites (id) ON DELETE CASCADE,
        role text NOT NULL,
        content text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS site_messages_site_idx ON site_messages (site_id, id)`;
    })().catch((error) => {
      ready = undefined;
      throw error;
    });
    return ready;
  };

  type Row = Record<string, unknown>;
  const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);
  const toSite = (r: Row): Site => ({
    id: r.id as string,
    ownerId: r.owner_id as string,
    name: r.name as string,
    language: r.language as Language,
    slug: (r.slug as string) ?? null,
    spec: (r.spec as SiteSpec) ?? null,
    publishedSpec: (r.published_spec as SiteSpec) ?? null,
    publishedAt: iso(r.published_at),
    paidAt: iso(r.paid_at),
    createdAt: iso(r.created_at)!,
    updatedAt: iso(r.updated_at)!,
  });

  return {
    async createSite(ownerId, firstMessage, language) {
      await ensure();
      const id = nanoid(12);
      await sql`INSERT INTO sites (id, owner_id, language) VALUES (${id}, ${ownerId}, ${language})`;
      await sql`INSERT INTO site_messages (site_id, role, content) VALUES (${id}, 'user', ${firstMessage})`;
      return id;
    },
    async getSite(id) {
      await ensure();
      const rows = await sql`SELECT * FROM sites WHERE id = ${id}`;
      return rows[0] ? toSite(rows[0]) : null;
    },
    async listSites(ownerId) {
      await ensure();
      const rows = await sql`
        SELECT id, name, slug, published_at, updated_at, spec->>'theme' AS theme
        FROM sites WHERE owner_id = ${ownerId} ORDER BY updated_at DESC LIMIT 50`;
      return rows.map((r) => ({
        id: r.id as string,
        name: r.name as string,
        slug: (r.slug as string) ?? null,
        publishedAt: iso(r.published_at),
        updatedAt: iso(r.updated_at)!,
        theme: (r.theme as string) ?? null,
      }));
    },
    async saveSpec(id, spec) {
      await ensure();
      await sql`UPDATE sites SET spec = ${JSON.stringify(spec)}::jsonb, name = ${spec.name}, updated_at = now() WHERE id = ${id}`;
    },
    async addMessage(siteId, message) {
      await ensure();
      await sql`INSERT INTO site_messages (site_id, role, content) VALUES (${siteId}, ${message.role}, ${message.content})`;
      await sql`UPDATE sites SET updated_at = now() WHERE id = ${siteId}`;
    },
    async getMessages(siteId) {
      await ensure();
      const rows = await sql`SELECT role, content FROM site_messages WHERE site_id = ${siteId} ORDER BY id`;
      return rows.map((r) => ({ role: r.role as Message["role"], content: r.content as string }));
    },
    async publish(id, slug) {
      await ensure();
      await sql`UPDATE sites SET slug = ${slug}, published_spec = spec, published_at = now(), updated_at = now() WHERE id = ${id}`;
    },
    async markPaid(id) {
      await ensure();
      await sql`UPDATE sites SET paid_at = COALESCE(paid_at, now()), updated_at = now() WHERE id = ${id}`;
    },
    async getPublished(slug) {
      await ensure();
      const rows = await sql`SELECT published_spec FROM sites WHERE slug = ${slug} AND published_spec IS NOT NULL`;
      return (rows[0]?.published_spec as SiteSpec) ?? null;
    },
    async slugOwner(slug) {
      await ensure();
      const rows = await sql`SELECT id FROM sites WHERE slug = ${slug}`;
      return (rows[0]?.id as string) ?? null;
    },
  };
}

/* ---------- Memory (local development only) ---------- */

type MemoryDb = { sites: Map<string, Site>; messages: Map<string, Message[]> };

function memoryStore(): Store {
  const g = globalThis as typeof globalThis & { __opendesMemory?: MemoryDb };
  g.__opendesMemory ??= { sites: new Map(), messages: new Map() };
  const db = g.__opendesMemory;
  const now = () => new Date().toISOString();

  return {
    async createSite(ownerId, firstMessage, language) {
      const id = nanoid(12);
      const t = now();
      db.sites.set(id, {
        id, ownerId, name: "", language, slug: null, spec: null,
        publishedSpec: null, publishedAt: null, paidAt: null, createdAt: t, updatedAt: t,
      });
      db.messages.set(id, [{ role: "user", content: firstMessage }]);
      return id;
    },
    async getSite(id) {
      const site = db.sites.get(id);
      return site ? structuredClone(site) : null;
    },
    async listSites(ownerId) {
      return [...db.sites.values()]
        .filter((s) => s.ownerId === ownerId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((s) => ({ id: s.id, name: s.name, slug: s.slug, publishedAt: s.publishedAt, updatedAt: s.updatedAt, theme: s.spec?.theme ?? null }));
    },
    async saveSpec(id, spec) {
      const site = db.sites.get(id);
      if (site) Object.assign(site, { spec: structuredClone(spec), name: spec.name, updatedAt: now() });
    },
    async addMessage(siteId, message) {
      db.messages.get(siteId)?.push(message);
      const site = db.sites.get(siteId);
      if (site) site.updatedAt = now();
    },
    async getMessages(siteId) {
      return structuredClone(db.messages.get(siteId) ?? []);
    },
    async publish(id, slug) {
      const site = db.sites.get(id);
      if (site) Object.assign(site, { slug, publishedSpec: structuredClone(site.spec), publishedAt: now(), updatedAt: now() });
    },
    async markPaid(id) {
      const site = db.sites.get(id);
      if (site && !site.paidAt) site.paidAt = now();
    },
    async getPublished(slug) {
      const site = [...db.sites.values()].find((s) => s.slug === slug && s.publishedSpec);
      return site?.publishedSpec ? structuredClone(site.publishedSpec) : null;
    },
    async slugOwner(slug) {
      return [...db.sites.values()].find((s) => s.slug === slug)?.id ?? null;
    },
  };
}

let store: Store | undefined;

export function sites(): Store {
  if (store) return store;
  const url = process.env.DATABASE_URL;
  if (url) {
    store = neonStore(url);
  } else if (process.env.NODE_ENV === "production" && !process.env.OPENDES_ALLOW_MEMORY_STORE) {
    throw new Error("DATABASE_URL is not set. The in-memory store only runs in development.");
  } else {
    console.warn("sites: DATABASE_URL not set, using the in-memory store. Data is lost on restart.");
    store = memoryStore();
  }
  return store;
}
