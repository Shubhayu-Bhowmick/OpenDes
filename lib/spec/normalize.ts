import { CTA_ACTIONS, type Brief, type Cta, type Section, type SiteSpec } from "./schema";
import { THEMES, type ThemeId } from "./themes";

/*
  Turns whatever the model returned into a safe, bounded SiteSpec.
  Never throws. Drops anything it can't use, trims every string, caps every
  list, and fixes calls to action that point at missing contact details.
*/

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

function safeUrl(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  try {
    const url = new URL(v.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function normalizeCta(v: unknown, contact: SiteSpec["contact"]): Cta | undefined {
  if (!isObj(v)) return undefined;
  const label = str(v.label, 32);
  if (!label) return undefined;
  let action = (CTA_ACTIONS as readonly string[]).includes(String(v.action)) ? (v.action as Cta["action"]) : "contact";
  const href = action === "link" ? safeUrl(v.href) : undefined;
  // Fall back to scrolling to contact if the needed detail is missing.
  if (action === "link" && !href) action = "contact";
  if (action === "whatsapp" && !contact.whatsapp) action = contact.phone ? "call" : "contact";
  if (action === "call" && !contact.phone) action = contact.whatsapp ? "whatsapp" : "contact";
  return href ? { label, action, href } : { label, action };
}

const titled = (item: unknown) => {
  if (!isObj(item)) return undefined;
  const title = str(item.title, 60);
  const text = str(item.text, 220);
  return title && text ? { title, text } : undefined;
};

function normalizeSection(raw: unknown, contact: SiteSpec["contact"]): Section | undefined {
  if (!isObj(raw)) return undefined;
  const heading = str(raw.heading, 90);
  switch (raw.type) {
    case "hero": {
      const primary = normalizeCta(raw.primary, contact);
      if (!heading || !primary) return undefined;
      const layout = ["center", "left", "split"].includes(String(raw.layout)) ? (raw.layout as "center") : "center";
      return {
        type: "hero",
        layout,
        badge: str(raw.badge, 50),
        heading,
        subheading: str(raw.subheading, 260) ?? "",
        primary,
        secondary: normalizeCta(raw.secondary, contact),
        facts: list(raw.facts, 3, (f) => str(f, 32)),
      };
    }
    case "offerings": {
      const items = list(raw.items, 12, (item) => {
        if (!isObj(item)) return undefined;
        const name = str(item.name, 60);
        return name ? { name, detail: str(item.detail, 160), price: str(item.price, 32) } : undefined;
      });
      if (!heading || items.length === 0) return undefined;
      const display = ["cards", "menu", "list"].includes(String(raw.display)) ? (raw.display as "cards") : "cards";
      return { type: "offerings", heading, intro: str(raw.intro, 240), display, items };
    }
    case "highlights": {
      const items = list(raw.items, 6, titled);
      return heading && items.length ? { type: "highlights", heading, items } : undefined;
    }
    case "steps": {
      const items = list(raw.items, 4, titled);
      return heading && items.length >= 2 ? { type: "steps", heading, items } : undefined;
    }
    case "about": {
      const body = str(raw.body, 800);
      return heading && body
        ? { type: "about", heading, body, points: list(raw.points, 6, (p) => str(p, 90)) }
        : undefined;
    }
    case "pricing": {
      const plans = list(raw.plans, 4, (plan) => {
        if (!isObj(plan)) return undefined;
        const name = str(plan.name, 40);
        const price = str(plan.price, 24);
        if (!name || !price) return undefined;
        return {
          name,
          price,
          period: str(plan.period, 24),
          features: list(plan.features, 6, (f) => str(f, 80)),
          featured: plan.featured === true,
        };
      });
      return heading && plans.length ? { type: "pricing", heading, intro: str(raw.intro, 240), plans } : undefined;
    }
    case "faq": {
      const items = list(raw.items, 8, (item) => {
        if (!isObj(item)) return undefined;
        const question = str(item.question, 120);
        const answer = str(item.answer, 400);
        return question && answer ? { question, answer } : undefined;
      });
      return heading && items.length ? { type: "faq", heading, items } : undefined;
    }
    case "contact":
      return heading ? { type: "contact", heading, body: str(raw.body, 240) } : undefined;
    case "cta": {
      const primary = normalizeCta(raw.primary, contact);
      return heading && primary ? { type: "cta", heading, body: str(raw.body, 240), primary } : undefined;
    }
    default:
      return undefined;
  }
}

export function normalizeSpec(raw: unknown, brief?: Brief | null): SiteSpec {
  const r = isObj(raw) ? raw : {};
  const c = isObj(r.contact) ? r.contact : {};
  const known = brief?.contact;
  const email = (v: unknown) =>
    typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? v.trim() : undefined;
  // Contact details in the brief always reach the site, even if the model left them out.
  const contact: SiteSpec["contact"] = {
    phone: cleanPhone(c.phone) ?? cleanPhone(known?.phone),
    whatsapp: cleanPhone(c.whatsapp) ?? cleanPhone(known?.whatsapp),
    email: email(c.email) ?? email(known?.email),
    address: str(c.address, 160) ?? str(known?.address, 160),
    hours: str(c.hours, 120) ?? str(known?.hours, 120),
  };

  const name = str(r.name, 60) ?? brief?.name ?? brief?.workingName ?? "Your business";
  let sections = list(r.sections, 9, (s) => normalizeSection(s, contact));

  // Exactly one hero, first.
  const heroIndex = sections.findIndex((s) => s.type === "hero");
  if (heroIndex === -1) {
    sections.unshift({
      type: "hero",
      layout: "center",
      heading: name,
      subheading: str(r.tagline, 200) ?? "",
      primary: normalizeCta({ label: "Get in touch", action: "whatsapp" }, contact)!,
      facts: [],
    });
  } else if (heroIndex > 0) {
    const [h] = sections.splice(heroIndex, 1);
    sections.unshift(h);
  }
  sections = sections.filter((s, i) => s.type !== "hero" || i === 0);

  // Always end with a way to reach the business.
  if (!sections.some((s) => s.type === "contact")) {
    sections.push({ type: "contact", heading: "Visit or get in touch" });
  }

  const language = r.language === "hi" || r.language === "both" ? r.language : "en";
  const theme = typeof r.theme === "string" && r.theme in THEMES ? (r.theme as ThemeId) : "dusk";

  return {
    name,
    tagline: str(r.tagline, 80) ?? name,
    city: str(r.city, 60),
    language,
    theme,
    contact,
    sections,
  };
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
