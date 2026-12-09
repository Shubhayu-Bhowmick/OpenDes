import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight, Check, Clock, Mail, MapPin, MessageCircle, Phone, Plus } from "lucide-react";
import { getTheme } from "@/lib/spec/themes";
import { telHref, whatsappHref } from "@/lib/spec/normalize";
import type { Cta, DeepPartial, PartialSite, Section } from "@/lib/spec/schema";
import "@fontsource-variable/fraunces/wght.css";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/noto-sans-devanagari/wght.css";
import "@fontsource-variable/source-serif-4/wght.css";
import "@fontsource/tiro-devanagari-hindi/400.css";
import "@fontsource/yatra-one/400.css";
import "./site.css";

/*
  Renders a site spec. Works for a finished spec (published pages) and for a
  half-streamed one (builder preview), so every field is treated as optional.
  No hooks: this renders on the server for published sites.
*/

type Mode = "live" | "preview";
type Contact = NonNullable<PartialSite["contact"]>;
type P<T> = DeepPartial<T>;
type Ctx = { spec: PartialSite; contact: Contact; mode: Mode; streaming: boolean };

/* ---------- helpers ---------- */

function ctaHref(cta: P<Cta>, contact: Contact) {
  switch (cta.action) {
    case "whatsapp":
      return contact.whatsapp ? whatsappHref(contact.whatsapp) : "#contact";
    case "call":
      return contact.phone ? telHref(contact.phone) : "#contact";
    case "link":
      return cta.href ?? "#contact";
    default:
      return "#contact";
  }
}

function CtaIcon({ action }: { action?: string }) {
  if (action === "whatsapp") return <MessageCircle className="size-[18px]" aria-hidden="true" />;
  if (action === "call") return <Phone className="size-[17px]" aria-hidden="true" />;
  if (action === "link") return <ArrowUpRight className="size-[18px]" aria-hidden="true" />;
  return null;
}

function Button({ cta, contact, variant }: { cta?: P<Cta>; contact: Contact; variant: string }) {
  if (!cta?.label) return null;
  const href = ctaHref(cta, contact);
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      className={`s-btn ${variant}`}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      <CtaIcon action={cta.action} />
      {cta.label}
    </a>
  );
}

function Skel({ w, h = 14, className = "" }: { w: string; h?: number; className?: string }) {
  return <div className={`s-skel ${className}`} style={{ width: w, height: h }} />;
}

function Heading({ text, ctx, className = "s-h2" }: { text?: string; ctx: Ctx; className?: string }) {
  if (text) return <h2 className={`s-display ${className}`}>{text}</h2>;
  return ctx.streaming ? <Skel w="60%" h={36} /> : null;
}

const isStr = (v: unknown): v is string => typeof v === "string" && v.length > 0;

/* ---------- header, footer, action bar ---------- */

function Header({ ctx }: { ctx: Ctx }) {
  const hero = ctx.spec.sections?.find((s) => s?.type === "hero") as P<Extract<Section, { type: "hero" }>> | undefined;
  return (
    <header className="s-header">
      <div className="s-wrap flex h-16 items-center justify-between gap-4">
        <a href="#top" className="s-display min-w-0 truncate text-[1.3rem]">
          {ctx.spec.name ?? <Skel w="8rem" h={20} />}
        </a>
        {hero?.primary?.label ? (
          <span className="hidden @2xl:block">
            <Button cta={hero.primary} contact={ctx.contact} variant="s-btn-primary !min-h-[2.6rem] !px-4 !text-[0.95rem]" />
          </span>
        ) : null}
      </div>
    </header>
  );
}

function Footer({ ctx }: { ctx: Ctx }) {
  return (
    <footer className="border-t" style={{ borderColor: "var(--s-line)" }}>
      <div className="s-wrap flex flex-col gap-2 py-10 @2xl:flex-row @2xl:items-center @2xl:justify-between">
        <div>
          <p className="s-display text-[1.2rem]">{ctx.spec.name}</p>
          <p className="s-muted text-[0.9rem]">
            {[ctx.spec.tagline, ctx.spec.city].filter(isStr).join(", ")}
          </p>
        </div>
        <a href="/" className="s-muted text-[0.85rem] hover:underline" target="_blank" rel="noopener">
          Made with OpenDes
        </a>
      </div>
    </footer>
  );
}

function ActionBar({ ctx }: { ctx: Ctx }) {
  const { phone, whatsapp } = ctx.contact;
  if (!phone && !whatsapp) return null;
  return (
    <div className="s-actionbar @3xl:hidden">
      {phone ? (
        <a href={telHref(phone)} className="s-btn s-btn-ghost flex-1">
          <Phone className="size-[17px]" aria-hidden="true" />
          Call
        </a>
      ) : null}
      {whatsapp ? (
        <a
          href={whatsappHref(whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className="s-btn flex-[1.5]"
          style={{ background: "#1F8A4C", color: "#fff" }}
        >
          <MessageCircle className="size-[18px]" aria-hidden="true" />
          WhatsApp
        </a>
      ) : null}
    </div>
  );
}

/* ---------- sections ---------- */

function Hero({ s, ctx }: { s: P<Extract<Section, { type: "hero" }>>; ctx: Ctx }) {
  const theme = getTheme(ctx.spec.theme);
  const facts = (s.facts ?? []).filter(isStr);
  const split = s.layout === "split";
  const left = s.layout === "left";
  const offerings = ctx.spec.sections?.find((x) => x?.type === "offerings") as
    | P<Extract<Section, { type: "offerings" }>>
    | undefined;
  const peek = (offerings?.items ?? []).filter((i) => i?.name).slice(0, 4);

  const text = (
    <div className={left ? "max-w-[38rem]" : "mx-auto flex max-w-[46rem] flex-col items-center text-center"}>
      {s.badge ? (
        <span className="s-chip mb-6" style={split ? { background: "rgba(255,255,255,0.14)", color: "var(--s-on-primary)" } : undefined}>
          {s.badge}
        </span>
      ) : null}
      {s.heading ? (
        <h1 className="s-display s-h1">{s.heading}</h1>
      ) : (
        <Skel w="80%" h={56} className={left ? "" : "mx-auto"} />
      )}
      {s.subheading ? (
        <p className="s-lead mt-5 max-w-[34rem]" style={split ? { color: "color-mix(in srgb, var(--s-on-primary) 82%, transparent)" } : undefined}>
          {s.subheading}
        </p>
      ) : ctx.streaming ? (
        <Skel w="70%" h={18} className={`mt-6 ${left ? "" : "mx-auto"}`} />
      ) : null}
      <div className={`mt-8 flex flex-wrap gap-3 ${left ? "" : "justify-center"}`}>
        <Button cta={s.primary} contact={ctx.contact} variant={split ? "s-btn-accent" : "s-btn-primary"} />
        <Button cta={s.secondary} contact={ctx.contact} variant={split ? "s-btn-ghost-inverse" : "s-btn-ghost"} />
      </div>
      {facts.length ? (
        <ul className={`mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[0.95rem] font-semibold ${left ? "" : "justify-center"}`}>
          {facts.map((fact) => (
            <li key={fact} className="flex items-center gap-2">
              <Check className="size-4" style={{ color: split ? "var(--s-accent)" : "var(--s-primary)" }} aria-hidden="true" />
              {fact}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );

  return (
    <section
      id="top"
      className="relative overflow-hidden"
      style={split ? { background: "var(--s-primary)", color: "var(--s-on-primary)", ["--s-motif-color" as string]: "var(--s-on-primary)" } : undefined}
    >
      <div className={`s-motif s-motif-${theme.motif}`} aria-hidden="true" />
      <div className="s-wrap relative py-20 @3xl:py-28">
        {left ? (
          <div className="grid items-center gap-12 @4xl:grid-cols-[1.25fr_1fr]">
            {text}
            {peek.length ? (
              <div className="s-surface p-2 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.35)]">
                <ul>
                  {peek.map((item, i) => (
                    <li
                      key={`${item?.name}-${i}`}
                      className="flex items-center justify-between gap-4 border-b px-4 py-4 last:border-b-0"
                    >
                      <span>
                        <span className="block font-bold">{item?.name}</span>
                        {item?.detail ? <span className="s-muted block text-[0.9rem] leading-snug">{item.detail}</span> : null}
                      </span>
                      {item?.price ? (
                        <span className="shrink-0 font-bold" style={{ color: "var(--s-primary)" }}>
                          {item.price}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : (
          text
        )}
      </div>
    </section>
  );
}

function Offerings({ s, ctx }: { s: P<Extract<Section, { type: "offerings" }>>; ctx: Ctx }) {
  const items = (s.items ?? []).filter((i) => i?.name);
  return (
    <section className="s-section" id="offerings">
      <div className="s-wrap">
        <div className="max-w-[40rem]">
          <Heading text={s.heading} ctx={ctx} />
          {s.intro ? <p className="s-lead mt-4">{s.intro}</p> : null}
        </div>

        {s.display === "menu" ? (
          <div className="s-surface mt-10 grid gap-x-12 p-6 @3xl:grid-cols-2 @3xl:p-10">
            {items.map((item, i) => (
              <div key={`${item?.name}-${i}`} className="py-3.5">
                <div className="flex items-end gap-3">
                  <span className="text-[1.08rem] font-bold">{item?.name}</span>
                  {item?.price ? (
                    <>
                      <span className="s-leader" aria-hidden="true" />
                      <span className="font-bold" style={{ color: "var(--s-primary)" }}>
                        {item.price}
                      </span>
                    </>
                  ) : null}
                </div>
                {item?.detail ? <p className="s-muted mt-0.5 text-[0.93rem] leading-snug">{item.detail}</p> : null}
              </div>
            ))}
          </div>
        ) : s.display === "list" ? (
          <ul className="mt-10 border-t">
            {items.map((item, i) => (
              <li key={`${item?.name}-${i}`} className="flex items-baseline justify-between gap-6 border-b py-5">
                <span>
                  <span className="s-h3 block">{item?.name}</span>
                  {item?.detail ? <span className="s-muted mt-1 block">{item.detail}</span> : null}
                </span>
                {item?.price ? <span className="shrink-0 font-bold">{item.price}</span> : null}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-10 grid gap-3 @2xl:grid-cols-2 @4xl:grid-cols-3">
            {items.map((item, i) => (
              <div key={`${item?.name}-${i}`} className="s-surface flex flex-col p-6">
                <span
                  aria-hidden="true"
                  className="mb-8 grid size-10 place-items-center rounded-full text-[0.95rem] font-bold"
                  style={{ background: "var(--s-accent)", color: "var(--s-on-accent)" }}
                >
                  {item?.name?.slice(0, 1)}
                </span>
                <h3 className="s-h3">{item?.name}</h3>
                {item?.detail ? <p className="s-muted mt-2 leading-relaxed">{item.detail}</p> : null}
                {item?.price ? (
                  <p className="mt-auto pt-6 text-[1.1rem] font-bold" style={{ color: "var(--s-primary)" }}>
                    {item.price}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function Highlights({ s, ctx }: { s: P<Extract<Section, { type: "highlights" }>>; ctx: Ctx }) {
  const items = (s.items ?? []).filter((i) => i?.title);
  return (
    <section className="s-section" style={{ background: "var(--s-surface)" }}>
      <div className="s-wrap">
        <Heading text={s.heading} ctx={ctx} className="s-h2 max-w-[36rem]" />
        <div className="mt-12 grid gap-x-10 gap-y-10 @2xl:grid-cols-2 @4xl:grid-cols-3">
          {items.map((item, i) => (
            <div key={`${item?.title}-${i}`} className="border-t pt-6">
              <span aria-hidden="true" className="mb-5 block size-3 rounded-[4px]" style={{ background: "var(--s-primary)" }} />
              <h3 className="s-h3">{item?.title}</h3>
              {item?.text ? <p className="s-muted mt-2 leading-relaxed">{item.text}</p> : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function About({ s, ctx }: { s: P<Extract<Section, { type: "about" }>>; ctx: Ctx }) {
  const points = (s.points ?? []).filter(isStr);
  return (
    <section className="s-section">
      <div className="s-wrap grid gap-10 @4xl:grid-cols-[1fr_1.3fr]">
        <Heading text={s.heading} ctx={ctx} />
        <div>
          {s.body ? <p className="s-lead !text-[var(--s-ink)]">{s.body}</p> : ctx.streaming ? <Skel w="90%" h={18} /> : null}
          {points.length ? (
            <ul className="mt-8 grid gap-3 @2xl:grid-cols-2">
              {points.map((point) => (
                <li key={point} className="flex items-start gap-3">
                  <span
                    className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full"
                    style={{ background: "var(--s-primary)", color: "var(--s-on-primary)" }}
                  >
                    <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function Steps({ s, ctx }: { s: P<Extract<Section, { type: "steps" }>>; ctx: Ctx }) {
  const items = (s.items ?? []).filter((i) => i?.title);
  return (
    <section className="s-section">
      <div className="s-wrap">
        <Heading text={s.heading} ctx={ctx} className="s-h2 max-w-[36rem]" />
        <ol className="mt-12 grid gap-3 @3xl:grid-cols-3">
          {items.map((item, i) => (
            <li key={`${item?.title}-${i}`} className="s-surface p-6">
              <span
                className="s-display grid size-11 place-items-center rounded-full text-[1.2rem]"
                style={{ background: "var(--s-primary)", color: "var(--s-on-primary)" }}
              >
                {i + 1}
              </span>
              <h3 className="s-h3 mt-6">{item?.title}</h3>
              {item?.text ? <p className="s-muted mt-2 leading-relaxed">{item.text}</p> : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Pricing({ s, ctx }: { s: P<Extract<Section, { type: "pricing" }>>; ctx: Ctx }) {
  const plans = (s.plans ?? []).filter((p) => p?.name);
  return (
    <section className="s-section" id="pricing">
      <div className="s-wrap">
        <div className="max-w-[40rem]">
          <Heading text={s.heading} ctx={ctx} />
          {s.intro ? <p className="s-lead mt-4">{s.intro}</p> : null}
        </div>
        <div className="mt-12 grid gap-3 @3xl:grid-cols-3">
          {plans.map((plan, i) => {
            const featured = plan?.featured === true;
            return (
              <div
                key={`${plan?.name}-${i}`}
                className="s-surface flex flex-col p-7"
                style={featured ? { background: "var(--s-primary)", color: "var(--s-on-primary)", borderColor: "transparent" } : undefined}
              >
                <h3 className="s-h3">{plan?.name}</h3>
                <p className="mt-5 flex items-baseline gap-1.5">
                  <span className="s-display text-[2.4rem]">{plan?.price}</span>
                  {plan?.period ? <span className="text-[0.95rem] opacity-75">{plan.period}</span> : null}
                </p>
                <ul className="mt-6 grid gap-2.5">
                  {(plan?.features ?? []).filter(isStr).map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[0.98rem]">
                      <Check className="mt-1 size-4 shrink-0" style={{ color: featured ? "var(--s-accent)" : "var(--s-primary)" }} aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Faq({ s, ctx }: { s: P<Extract<Section, { type: "faq" }>>; ctx: Ctx }) {
  const items = (s.items ?? []).filter((i) => i?.question);
  return (
    <section className="s-section">
      <div className="s-wrap grid gap-10 @4xl:grid-cols-[1fr_1.4fr]">
        <Heading text={s.heading} ctx={ctx} />
        <div className="border-t">
          {items.map((item, i) => (
            <details key={`${item?.question}-${i}`} className="s-faq border-b">
              <summary className="flex items-center justify-between gap-6 py-5 text-[1.08rem] font-bold">
                {item?.question}
                <Plus className="s-faq-icon size-5 shrink-0" style={{ color: "var(--s-primary)" }} aria-hidden="true" />
              </summary>
              {item?.answer ? <p className="s-muted max-w-[40rem] pb-6 leading-relaxed">{item.answer}</p> : null}
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function ContactRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-4 border-b px-5 py-4 last:border-b-0">
      <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full" style={{ background: "color-mix(in srgb, var(--s-primary) 10%, transparent)", color: "var(--s-primary)" }}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="s-muted text-[0.82rem] font-semibold">{label}</p>
        <div className="font-semibold">{children}</div>
      </div>
    </div>
  );
}

function Contact({ s, ctx }: { s: P<Extract<Section, { type: "contact" }>>; ctx: Ctx }) {
  const { phone, whatsapp, email, address, hours } = ctx.contact;
  const any = phone || whatsapp || email || address || hours;
  const mapsQuery = [ctx.spec.name, address, ctx.spec.city].filter(isStr).join(", ");
  return (
    <section className="s-section" id="contact">
      <div className="s-wrap grid gap-10 @4xl:grid-cols-[1fr_1.2fr]">
        <div>
          <Heading text={s.heading} ctx={ctx} />
          {s.body ? <p className="s-lead mt-4">{s.body}</p> : null}
        </div>
        {any ? (
          <div className="s-surface overflow-hidden">
            {phone ? (
              <ContactRow icon={<Phone className="size-4" />} label="Call">
                <a href={telHref(phone)} className="hover:underline">{phone}</a>
              </ContactRow>
            ) : null}
            {whatsapp ? (
              <ContactRow icon={<MessageCircle className="size-4" />} label="WhatsApp">
                <a href={whatsappHref(whatsapp)} target="_blank" rel="noopener noreferrer" className="hover:underline">
                  Message us
                </a>
              </ContactRow>
            ) : null}
            {address ? (
              <ContactRow icon={<MapPin className="size-4" />} label="Address">
                <span className="block">{address}</span>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-[0.9rem] underline"
                  style={{ color: "var(--s-primary)" }}
                >
                  Open in Maps
                </a>
              </ContactRow>
            ) : null}
            {hours ? (
              <ContactRow icon={<Clock className="size-4" />} label="Hours">
                {hours}
              </ContactRow>
            ) : null}
            {email ? (
              <ContactRow icon={<Mail className="size-4" />} label="Email">
                <a href={`mailto:${email}`} className="break-all hover:underline">{email}</a>
              </ContactRow>
            ) : null}
          </div>
        ) : ctx.mode === "preview" && !ctx.streaming ? (
          <div className="s-surface s-muted p-6 text-[0.95rem]" style={{ borderStyle: "dashed" }}>
            Add your phone number, address and opening hours in the chat, and they&apos;ll show here
            with Call and WhatsApp buttons.
          </div>
        ) : null}
      </div>
    </section>
  );
}

function CtaBand({ s, ctx }: { s: P<Extract<Section, { type: "cta" }>>; ctx: Ctx }) {
  return (
    <section className="s-section !pt-0">
      <div className="s-wrap">
        <div
          className="relative overflow-hidden px-6 py-14 text-center @3xl:py-20"
          style={{ background: "var(--s-primary)", color: "var(--s-on-primary)", borderRadius: "calc(var(--s-radius) * 1.4)" }}
        >
          <div className={`s-motif s-motif-${getTheme(ctx.spec.theme).motif}`} style={{ ["--s-motif-color" as string]: "var(--s-on-primary)" }} aria-hidden="true" />
          <div className="relative mx-auto max-w-[36rem]">
            {s.heading ? <h2 className="s-display s-h2">{s.heading}</h2> : null}
            {s.body ? <p className="mt-4 text-[1.1rem] opacity-85">{s.body}</p> : null}
            <div className="mt-8 flex justify-center">
              <Button cta={s.primary} contact={ctx.contact} variant="s-btn-accent" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionView({ s, ctx }: { s: P<Section>; ctx: Ctx }) {
  switch (s.type) {
    case "hero":
      return <Hero s={s} ctx={ctx} />;
    case "offerings":
      return <Offerings s={s} ctx={ctx} />;
    case "highlights":
      return <Highlights s={s} ctx={ctx} />;
    case "about":
      return <About s={s} ctx={ctx} />;
    case "steps":
      return <Steps s={s} ctx={ctx} />;
    case "pricing":
      return <Pricing s={s} ctx={ctx} />;
    case "faq":
      return <Faq s={s} ctx={ctx} />;
    case "contact":
      return <Contact s={s} ctx={ctx} />;
    case "cta":
      return <CtaBand s={s} ctx={ctx} />;
    default:
      return null;
  }
}

/* ---------- root ---------- */

export function themeVars(themeId: unknown): CSSProperties {
  const t = getTheme(themeId);
  return {
    "--s-bg": t.colors.bg,
    "--s-surface": t.colors.surface,
    "--s-ink": t.colors.ink,
    "--s-muted": t.colors.muted,
    "--s-primary": t.colors.primary,
    "--s-on-primary": t.colors.onPrimary,
    "--s-accent": t.colors.accent,
    "--s-on-accent": t.colors.onAccent,
    "--s-line": t.colors.line,
    "--s-radius": `${t.radius}px`,
    "--s-display": t.display.family,
    "--s-display-weight": t.display.weight,
    "--s-display-stretch": t.display.stretch ?? "100%",
    "--s-display-tracking": t.display.tracking,
    "--s-display-leading": t.display.leading,
    "--s-body": t.body,
  } as CSSProperties;
}

export function SiteRenderer({
  spec,
  mode = "live",
  streaming = false,
}: {
  spec: PartialSite;
  mode?: Mode;
  streaming?: boolean;
}) {
  const ctx: Ctx = { spec, contact: spec.contact ?? {}, mode, streaming };
  const sections = (spec.sections ?? []).filter((s): s is P<Section> => Boolean(s?.type));
  return (
    <div className={`s-root ${mode === "live" ? "s-live" : ""}`} lang={spec.language === "hi" ? "hi" : "en"} style={themeVars(spec.theme)}>
      <Header ctx={ctx} />
      <main>
        {sections.map((s, i) => (
          <div key={`${i}-${s.type}`} className={mode === "preview" ? "s-enter" : undefined}>
            <SectionView s={s} ctx={ctx} />
          </div>
        ))}
        {streaming ? (
          <div className="s-wrap py-16">
            <Skel w="40%" h={32} />
            <Skel w="75%" h={14} className="mt-5" />
            <Skel w="60%" h={14} className="mt-3" />
          </div>
        ) : null}
      </main>
      {!streaming ? <Footer ctx={ctx} /> : null}
      <ActionBar ctx={ctx} />
    </div>
  );
}
