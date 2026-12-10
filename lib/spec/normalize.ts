import type { Brief } from "./schema";

/* Clamps what the model returns into safe, bounded values. Never throws. */

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

function str(v: unknown, max: number): string | undefined {
  if (typeof v !== "string") return undefined;
  const clean = v.replace(/\s+/g, " ").trim();
  if (clean === "") return undefined;
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

function list<T>(v: unknown, max: number, map: (item: unknown) => T | undefined): T[] {
  if (!Array.isArray(v)) return [];
  const out: T[] = [];
  for (const item of v) {
    const mapped = map(item);
    if (mapped !== undefined) out.push(mapped);
    if (out.length >= max) break;
  }
  return out;
}

/** Keeps digits and a leading +. Returns undefined unless it looks like a phone number. */
export function cleanPhone(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const digits = v.replace(/[^\d+]/g, "");
  const count = digits.replace(/\D/g, "").length;
  return count >= 8 && count <= 15 ? digits : undefined;
}

export function telHref(phone: string) {
  return `tel:${phone}`;
}

export function whatsappHref(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) digits = `91${digits.slice(1)}`;
  return `https://wa.me/${digits}`;
}

const strList = (v: unknown, max: number, len: number) => list(v, max, (x) => str(x, len));

/** Clamps the business brief the model returns. Never throws. */
export function normalizeBrief(raw: unknown, previous?: Brief | null): Brief {
  const r = isObj(raw) ? raw : {};
  const c = isObj(r.contact) ? r.contact : {};
  const prev = previous ?? null;
  const offerings = list(r.offerings, 30, (o) => {
    if (!isObj(o)) return undefined;
    const name = str(o.name, 60);
    return name ? { name, price: str(o.price, 32), confirmed: o.confirmed === true } : undefined;
  });
  const keep = <T,>(value: T | undefined, old: T | undefined) => value ?? old;
  return {
    name: keep(str(r.name, 60), prev?.name),
    workingName: str(r.workingName, 60) ?? prev?.workingName ?? "Your business",
    category: str(r.category, 60) ?? prev?.category ?? "small business",
    city: keep(str(r.city, 60), prev?.city),
    area: keep(str(r.area, 80), prev?.area),
    offerings: offerings.length ? offerings : (prev?.offerings ?? []),
    contact: {
      // A contact detail, once given, is never silently dropped.
      phone: cleanPhone(c.phone) ?? prev?.contact.phone,
      whatsapp: cleanPhone(c.whatsapp) ?? prev?.contact.whatsapp,
      email: keep(str(c.email, 120), prev?.contact.email),
      address: keep(str(c.address, 160), prev?.contact.address),
      hours: keep(str(c.hours, 120), prev?.contact.hours),
    },
    facts: strList(r.facts, 20, 200),
    style: strList(r.style, 10, 120),
    assumptions: strList(r.assumptions, 10, 160),
    missing: strList(r.missing, 6, 80),
  };
}

/** Quick replies for the chat, from the model. */
export function normalizeSuggestions(raw: unknown): string[] {
  return strList(raw, 3, 80);
}
