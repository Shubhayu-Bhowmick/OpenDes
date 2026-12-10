import "server-only";
import { neon } from "@neondatabase/serverless";
import { nanoid } from "nanoid";
import type { Brief } from "@/lib/spec/schema";

/*
  Sites, their versions and their chat history.
  Neon Postgres when DATABASE_URL is set. Otherwise an in-memory store, which
  is fine for local development but loses everything on restart and does not
  work across serverless instances, so it refuses to run in production.

  Every saved page is a version (site_versions), which gives undo and
  restore. sites.html is the current draft; sites.published_html is live.

  Tables are created on first use for now; move to Drizzle migrations later.
*/

export type Language = "en" | "hi" | "both";

export type Site = {
  id: string;
  ownerId: string;
  name: string;
  language: Language;
  slug: string | null;
  /** The current draft page (compiled HTML). */
  html: string | null;
  /** What we know about the business: the builder's memory between turns. */
  brief: Brief | null;
  publishedHtml: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SiteSummary = Pick<Site, "id" | "name" | "slug" | "publishedAt" | "updatedAt">;
export type Message = { role: "user" | "assistant"; content: string };
export type VersionInfo = { id: string; note: string; createdAt: string };

interface Store {
  createSite(ownerId: string, firstMessage: string, language: Language): Promise<string>;
  getSite(id: string): Promise<Site | null>;
  listSites(ownerId: string): Promise<SiteSummary[]>;
  /** Saves a new draft version and returns its id. */
  saveDraft(id: string, html: string, brief: Brief | null, name: string, note: string): Promise<string>;
  listVersions(id: string): Promise<VersionInfo[]>;
  /** Makes an older version the current draft (as a new version). */
  restoreVersion(id: string, versionId: string): Promise<{ html: string; versionId: string } | null>;
  addMessage(siteId: string, message: Message): Promise<void>;
  getMessages(siteId: string): Promise<Message[]>;
  publish(id: string, slug: string): Promise<void>;
  getPublishedHtml(slug: string): Promise<string | null>;
  slugOwner(slug: string): Promise<string | null>;
  /** Moves every site from one owner to another (signing in after building anonymously). */
  adoptOwner(from: string, to: string): Promise<number>;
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
        published_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS sites_owner_idx ON sites (owner_id, updated_at DESC)`;
      await sql`ALTER TABLE sites ADD COLUMN IF NOT EXISTS brief jsonb`;
      await sql`ALTER TABLE sites ADD COLUMN IF NOT EXISTS html text`;
      await sql`ALTER TABLE sites ADD COLUMN IF NOT EXISTS published_html text`;
      await sql`CREATE TABLE IF NOT EXISTS site_versions (
        id text PRIMARY KEY,
        site_id text NOT NULL REFERENCES sites (id) ON DELETE CASCADE,
        html text NOT NULL,
        brief jsonb,
        note text NOT NULL DEFAULT '',
        created_at timestamptz NOT NULL DEFAULT now()
      )`;
      await sql`CREATE INDEX IF NOT EXISTS site_versions_site_idx ON site_versions (site_id, created_at DESC)`;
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
    html: (r.html as string) ?? null,
    brief: (r.brief as Brief) ?? null,
    publishedHtml: (r.published_html as string) ?? null,
    publishedAt: iso(r.published_at),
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
        SELECT id, name, slug, published_at, updated_at FROM sites
        WHERE owner_id = ${ownerId} ORDER BY updated_at DESC LIMIT 50`;
      return rows.map((r) => ({
        id: r.id as string,
        name: r.name as string,
        slug: (r.slug as string) ?? null,
        publishedAt: iso(r.published_at),
        updatedAt: iso(r.updated_at)!,
      }));
    },
    async saveDraft(id, html, brief, name, note) {
      await ensure();
      const versionId = nanoid(12);
      const briefJson = brief ? JSON.stringify(brief) : null;
      await sql`INSERT INTO site_versions (id, site_id, html, brief, note) VALUES (${versionId}, ${id}, ${html}, ${briefJson}::jsonb, ${note})`;
      await sql`UPDATE sites SET html = ${html}, brief = COALESCE(${briefJson}::jsonb, brief), name = ${name}, updated_at = now() WHERE id = ${id}`;
      return versionId;
    },
    async listVersions(id) {
      await ensure();
      const rows = await sql`SELECT id, note, created_at FROM site_versions WHERE site_id = ${id} ORDER BY created_at DESC LIMIT 30`;
      return rows.map((r) => ({ id: r.id as string, note: r.note as string, createdAt: iso(r.created_at)! }));
    },
    async restoreVersion(id, versionId) {
      await ensure();
      const rows = await sql`SELECT html, brief, note FROM site_versions WHERE id = ${versionId} AND site_id = ${id}`;
      if (!rows[0]) return null;
      const html = rows[0].html as string;
      const brief = (rows[0].brief as Brief) ?? null;
      const site = await this.getSite(id);
      const newId = await this.saveDraft(id, html, brief, site?.name ?? "", `Restored: ${rows[0].note as string}`);
      return { html, versionId: newId };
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
      await sql`UPDATE sites SET slug = ${slug}, published_html = html, published_at = now(), updated_at = now() WHERE id = ${id}`;
    },
    async getPublishedHtml(slug) {
      await ensure();
      const rows = await sql`SELECT published_html FROM sites WHERE slug = ${slug} AND published_html IS NOT NULL`;
      return (rows[0]?.published_html as string) ?? null;
    },
    async slugOwner(slug) {
      await ensure();
      const rows = await sql`SELECT id FROM sites WHERE slug = ${slug}`;
      return (rows[0]?.id as string) ?? null;
    },
    async adoptOwner(from, to) {
      await ensure();
      const rows = await sql`UPDATE sites SET owner_id = ${to} WHERE owner_id = ${from} RETURNING id`;
      return rows.length;
    },
  };
}

/* ---------- Memory (local development only) ---------- */

type MemoryVersion = { id: string; siteId: string; html: string; brief: Brief | null; note: string; createdAt: string };
type MemoryDb = { sites: Map<string, Site>; messages: Map<string, Message[]>; versions: MemoryVersion[] };

function memoryStore(): Store {
  const g = globalThis as typeof globalThis & { __opendesMemory2?: MemoryDb };
  g.__opendesMemory2 ??= { sites: new Map(), messages: new Map(), versions: [] };
  const db = g.__opendesMemory2;
  const now = () => new Date().toISOString();

  const store: Store = {
    async createSite(ownerId, firstMessage, language) {
      const id = nanoid(12);
      const t = now();
      db.sites.set(id, {
        id, ownerId, name: "", language, slug: null, html: null, brief: null,
        publishedHtml: null, publishedAt: null, createdAt: t, updatedAt: t,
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
        .map((s) => ({ id: s.id, name: s.name, slug: s.slug, publishedAt: s.publishedAt, updatedAt: s.updatedAt }));
    },
    async saveDraft(id, html, brief, name, note) {
      const site = db.sites.get(id);
      const versionId = nanoid(12);
      db.versions.push({ id: versionId, siteId: id, html, brief: brief ? structuredClone(brief) : null, note, createdAt: now() });
      if (site) Object.assign(site, { html, name, updatedAt: now(), ...(brief ? { brief: structuredClone(brief) } : {}) });
      return versionId;
    },
    async listVersions(id) {
      return db.versions
        .filter((v) => v.siteId === id)
        .slice(-30)
        .reverse()
        .map((v) => ({ id: v.id, note: v.note, createdAt: v.createdAt }));
    },
    async restoreVersion(id, versionId) {
      const v = db.versions.find((x) => x.id === versionId && x.siteId === id);
      if (!v) return null;
      const site = db.sites.get(id);
      const newId = await store.saveDraft(id, v.html, v.brief, site?.name ?? "", `Restored: ${v.note}`);
      return { html: v.html, versionId: newId };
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
      if (site) Object.assign(site, { slug, publishedHtml: site.html, publishedAt: now(), updatedAt: now() });
    },
    async getPublishedHtml(slug) {
      return [...db.sites.values()].find((s) => s.slug === slug && s.publishedHtml)?.publishedHtml ?? null;
    },
    async slugOwner(slug) {
      return [...db.sites.values()].find((s) => s.slug === slug)?.id ?? null;
    },
    async adoptOwner(from, to) {
      let n = 0;
      for (const site of db.sites.values()) {
        if (site.ownerId !== from) continue;
        site.ownerId = to;
        n++;
      }
      return n;
    },
  };
  return store;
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
