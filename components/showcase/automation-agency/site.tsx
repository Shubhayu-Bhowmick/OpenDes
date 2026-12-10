"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";

/*
  Loopwright, a fictional AI automation studio. An example of the kind of
  site OpenDes aims to build. The studio, its clients and its work are
  made up, and the page says so.
*/

const v = (vars: Record<string, string | number>) => vars as CSSProperties;

/* ---------- Brand ---------- */

function Mark({ className = "" }: { className?: string }) {
  // Two nodes and a loop that runs between them.
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M12 24c0-6.6 5.4-12 12-12s12 5.4 12 12-5.4 12-12 12" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M24 36c-4 0-6.5-1.6-8.4-4" fill="none" stroke="var(--lw-orange)" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="12" cy="24" r="4.2" fill="var(--lw-orange)" />
      <circle cx="36" cy="24" r="4.2" fill="none" stroke="currentColor" strokeWidth="3.2" />
    </svg>
  );
}

/* ---------- Small pieces ---------- */

function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`lw-mono text-[12px] text-[var(--lw-muted)] ${className}`}>{children}</p>;
}

function SectionHead({ num, label, title }: { num: string; label: string; title: ReactNode }) {
  return (
    <div className="grid gap-6 md:grid-cols-12" data-reveal>
      <Label className="md:col-span-3">
        <span className="text-[var(--lw-orange)]">{num}</span> / {label}
      </Label>
      <h2 className="lw-display text-[clamp(2.6rem,7vw,6.5rem)] md:col-span-9">{title}</h2>
    </div>
  );
}

function Button({ href, children, primary = false }: { href: string; children: ReactNode; primary?: boolean }) {
  return (
    <a
      href={href}
      className={`lw-btn lw-mono inline-flex items-center gap-2 rounded-full px-5 py-3 text-[12.5px] font-semibold ${
        primary
          ? "bg-[var(--lw-lime)] text-[#0e1015] hover:bg-[var(--lw-ink)] hover:text-[var(--lw-bg)]"
          : "border border-[var(--lw-line)] text-[var(--lw-ink)] hover:border-[var(--lw-ink)]"
      }`}
    >
      {children}
    </a>
  );
}

/* ---------- Header ---------- */

const NAV = [
  ["Systems", "#systems"],
  ["Capabilities", "#capabilities"],
  ["Process", "#process"],
  ["Studio", "#rule"],
  ["Contact", "#contact"],
] as const;

function Header({ theme, onTheme }: { theme: "dark" | "light"; onTheme: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--lw-line)] bg-[color-mix(in_oklab,var(--lw-bg)_86%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-[1400px] items-center justify-between px-5 sm:px-10">
        <a href="#top" className="flex items-center gap-3" aria-label="Loopwright, home">
          <Mark className="size-9" />
          <span className="text-[19px] font-bold tracking-[-0.04em]">loopwright</span>
        </a>
        <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
          {NAV.map(([label, href]) => (
            <a key={href} href={href} className="lw-mono text-[12.5px] text-[var(--lw-ink)] opacity-80 transition-opacity hover:opacity-100">
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="lw-btn grid size-11 place-items-center rounded-full border border-[var(--lw-line)] hover:border-[var(--lw-ink)]"
          >
            <svg viewBox="0 0 20 20" className="size-[18px]" aria-hidden="true">
              <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M10 2.5a7.5 7.5 0 0 1 0 15z" fill="currentColor" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="lw-menu"
            className="lw-btn lw-mono rounded-full border border-[var(--lw-line)] px-4 py-2.5 text-[12px] lg:hidden"
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>
      {open ? (
        <nav id="lw-menu" aria-label="Menu" className="border-t border-[var(--lw-line)] px-5 pb-8 pt-4 lg:hidden">
          {NAV.map(([label, href], i) => (
            <a
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              style={v({ "--i": i })}
              className="lw-fade lw-display block py-2 text-[2.6rem]"
            >
              {label}
            </a>
          ))}
        </nav>
      ) : null}
    </header>
  );
}

/* ---------- Hero ---------- */

function Hero() {
  return (
    <section id="top" aria-labelledby="lw-hero-title" className="relative overflow-hidden">
      <svg
        className="lw-arc pointer-events-none absolute -right-[38vw] -top-[30vw] size-[95vw] max-w-none sm:-right-[22vw] sm:-top-[18vw] sm:size-[70vw]"
        viewBox="0 0 1000 1000"
        aria-hidden="true"
      >
        <circle cx="500" cy="500" r="498" fill="none" stroke="var(--lw-line)" strokeWidth="1.5" />
      </svg>

      <div className="relative mx-auto max-w-[1400px] px-5 pb-20 pt-14 sm:px-10 sm:pt-20">
        <div className="lw-fade flex flex-wrap items-start justify-between gap-4" style={v({ "--i": 0 })}>
          <p className="lw-mono text-[12px] text-[var(--lw-lime-ink)]">AI automation studio / agents, workflows, integrations</p>
          <p className="lw-mono text-[12px] text-[var(--lw-muted)]">
            2026 <span className="mx-3 opacity-40">·</span> BLR / Worldwide
          </p>
        </div>

        <h1 id="lw-hero-title" className="lw-display lw-caps relative mt-10 text-[clamp(3.3rem,12.4vw,13rem)] sm:mt-14">
          <span className="lw-line" style={v({ "--i": 0 })}>
            <span>Work that</span>
          </span>
          <span className="flex items-end">
            <span className="lw-line pl-[9vw] text-[var(--lw-orange)]" style={v({ "--i": 1 })}>
              <span>runs</span>
            </span>
            <span aria-hidden="true" className="lw-rule mb-[0.12em] ml-[3vw] hidden h-[2px] flex-1 bg-[var(--lw-orange)] sm:block" />
          </span>
          <span className="lw-line" style={v({ "--i": 2 })}>
            <span>itself.</span>
          </span>
        </h1>

        <p
          aria-hidden="true"
          className="lw-sticker lw-mono absolute right-5 top-[46%] select-none bg-[var(--lw-lime)] px-4 py-2.5 text-[13px] font-bold text-[#0e1015] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)] sm:right-14 sm:top-[30%] sm:px-6 sm:py-4 sm:text-[17px]"
        >
          Not a chatbot.
        </p>

        <div className="mt-16 grid items-end gap-10 md:grid-cols-12 md:gap-6">
          <div className="lw-fade md:col-span-5" style={v({ "--i": 2 })}>
            <span className="lw-pulse relative block size-11 rounded-full bg-[var(--lw-lime)]" aria-hidden="true" />
            <p className="lw-mono mt-6 text-[12px] text-[var(--lw-muted)]">
              Taking two new builds for January
            </p>
          </div>
          <div className="lw-fade md:col-span-7" style={v({ "--i": 3 })}>
            <p className="text-[clamp(1.6rem,3vw,2.6rem)] font-medium leading-[1.08] tracking-[-0.035em]">
              Agents that do the dull work.
              <br />
              <span className="text-[var(--lw-muted)]">Engineers who keep them honest.</span>
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="#contact" primary>
                Book a workflow audit
              </Button>
              <Button href="#systems">See the systems</Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Tools marquee ---------- */

const TOOLS = ["Gmail", "WhatsApp", "Tally", "Zoho", "HubSpot", "Google Sheets", "Slack", "Razorpay", "Notion", "Shopify", "Outlook", "Airtable"];

function Marquee() {
  const row = [...TOOLS, ...TOOLS];
  return (
    <div className="lw-marquee-wrap overflow-hidden border-y border-[var(--lw-line)] py-6" aria-label="Tools we connect">
      <div className="lw-marquee">
        {row.map((tool, i) => (
          <span key={i} aria-hidden={i >= TOOLS.length} className="flex items-center whitespace-nowrap">
            <span className="lw-display px-8 text-[clamp(1.8rem,3.6vw,3rem)] text-transparent [-webkit-text-stroke:1px_var(--lw-muted)]">
              {tool}
            </span>
            <span className="size-2.5 rounded-full bg-[var(--lw-orange)]" />
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- The signature: a workflow that is actually running ---------- */

const FLOW_PATH = "M 60 140 C 160 140, 170 60, 270 60 S 380 140, 480 140 S 600 220, 700 220";
const NODES = [
  { x: 60, y: 140, label: "Inbox", sub: "invoice.pdf" },
  { x: 270, y: 60, label: "Agent", sub: "reads + extracts" },
  { x: 480, y: 140, label: "Checks", sub: "GST, totals, dupes" },
  { x: 700, y: 220, label: "Tally", sub: "voucher posted" },
];

const LOG = [
  ["invoice_2231.pdf", "parsed, 14 lines", "Tally voucher"],
  ["order #8812", "WhatsApp reply sent", "Sheet updated"],
  ["lead: Ananya K.", "scored 82/100", "Assigned to Rahul"],
  ["invoice_2232.pdf", "GST mismatch", "Sent for review"],
  ["refund #551", "policy checked", "Razorpay refund"],
  ["ticket #1204", "drafted reply", "Waiting for sign-off"],
  ["invoice_2233.pdf", "parsed, 6 lines", "Tally voucher"],
] as const;

function clock(offset: number) {
  const base = 9 * 3600 + 41 * 60 + 2 + offset * 7;
  const h = Math.floor(base / 3600);
  const m = Math.floor((base % 3600) / 60);
  const s = base % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function LiveFlow() {
  const [tick, setTick] = useState(3);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = setTimeout(() => setMoving(true), 0);
    const timer = setInterval(() => setTick((t) => t + 1), 1700);
    return () => {
      clearTimeout(start);
      clearInterval(timer);
    };
  }, []);
  const rows = Array.from({ length: Math.min(tick, 6) }, (_, i) => tick - 1 - i);

  return (
    <section aria-labelledby="lw-flow-title" className="mx-auto max-w-[1400px] px-5 py-28 sm:px-10 sm:py-36">
      <div className="grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-4" data-reveal>
          <Label>
            <span className="text-[var(--lw-orange)]">Live</span> / what a system looks like
          </Label>
          <h2 id="lw-flow-title" className="lw-display mt-6 text-[clamp(2.4rem,5vw,4.6rem)]">
            Invoices in.
            <br />
            Vouchers out.
          </h2>
          <p className="mt-6 max-w-[38ch] text-[17px] leading-relaxed text-[var(--lw-muted)]">
            One of our builds, simplified: suppliers email invoices, an agent reads them, checks catch anything odd,
            and clean entries land in Tally. Anything unsure waits for a person.
          </p>
        </div>

        <div className="lg:col-span-8" data-reveal style={v({ "--d": 2 })}>
          <div className="overflow-hidden rounded-[22px] border border-[var(--lw-line)] bg-[var(--lw-bg-2)]">
            <div className="relative">
              <svg viewBox="0 0 760 290" className="block w-full" role="img" aria-label="Workflow: inbox, agent, checks, Tally">
                <path d={FLOW_PATH} fill="none" stroke="var(--lw-line)" strokeWidth="2" />
                <path d={FLOW_PATH} fill="none" stroke="var(--lw-orange)" strokeWidth="2" strokeDasharray="4 10" opacity="0.6" />
                {moving
                  ? [0, 1, 2].map((p) => (
                      <circle key={p} r="6" fill="var(--lw-lime)" opacity="0" style={{ filter: "drop-shadow(0 0 6px var(--lw-lime))" }}>
                        <animateMotion dur="4.8s" begin={`${p * 1.6}s`} repeatCount="indefinite" path={FLOW_PATH} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.23 1 0.32 1" />
                        <animate attributeName="opacity" dur="4.8s" begin={`${p * 1.6}s`} repeatCount="indefinite" values="0;1;1;0" keyTimes="0;0.08;0.88;1" />
                      </circle>
                    ))
                  : null}
                {NODES.map((n, i) => (
                  <g key={n.label}>
                    <circle className="lw-node-glow" style={v({ "--n": i })} cx={n.x} cy={n.y} r="26" fill="var(--lw-lime)" opacity="0" />
                    <circle cx={n.x} cy={n.y} r="17" fill="var(--lw-bg)" stroke={i === 3 ? "var(--lw-lime)" : "var(--lw-ink)"} strokeWidth="2" />
                    <circle cx={n.x} cy={n.y} r="5" fill={i === 0 ? "var(--lw-orange)" : "var(--lw-ink)"} />
                    <text x={n.x} y={n.y + (n.y > 150 ? -36 : 46)} textAnchor="middle" fill="var(--lw-ink)" fontFamily="var(--lw-display)" fontWeight="700" fontSize="17" letterSpacing="-0.5">
                      {n.label}
                    </text>
                    <text x={n.x} y={n.y + (n.y > 150 ? -18 : 64)} textAnchor="middle" fill="var(--lw-muted)" fontFamily="var(--lw-mono)" fontSize="10.5" letterSpacing="0.6">
                      {n.sub.toUpperCase()}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
            <div className="border-t border-[var(--lw-line)] px-5 py-4 sm:px-6" aria-live="off">
              <div className="flex items-center justify-between">
                <p className="lw-mono text-[11px] text-[var(--lw-muted)]">Run log, today</p>
                <p className="lw-mono flex items-center gap-2 text-[11px] text-[var(--lw-lime-ink)]">
                  <span className="lw-pulse relative block size-2 rounded-full bg-[var(--lw-lime)]" aria-hidden="true" />
                  Running
                </p>
              </div>
              <ol className="mt-3 h-[168px] overflow-hidden font-[var(--lw-mono)] text-[12.5px]">
                {rows.map((n) => {
                  const [item, step, result] = LOG[n % LOG.length];
                  const review = /review|sign-off/.test(result);
                  return (
                    <li key={n} className="lw-log-row flex gap-4 border-b border-[var(--lw-line)] py-1.5 last:border-0" style={{ fontFamily: "var(--lw-mono)" }}>
                      <span className="text-[var(--lw-faint)] tabular-nums">{clock(n)}</span>
                      <span className="min-w-0 flex-1 truncate">
                        {item} <span className="text-[var(--lw-faint)]">→</span> {step}{" "}
                        <span className="text-[var(--lw-faint)]">→</span>{" "}
                        <span className={review ? "text-[var(--lw-orange)]" : "text-[var(--lw-lime-ink)]"}>{result}</span>
                      </span>
                      <span className={review ? "text-[var(--lw-orange)]" : "text-[var(--lw-lime-ink)]"}>{review ? "●" : "✓"}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Selected systems ---------- */

function ArtInvoices() {
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" aria-hidden="true">
      <rect width="400" height="260" fill="var(--lw-orange)" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${110 + i * 26} ${40 + i * 18}) rotate(${-8 + i * 6})`}>
          <rect width="150" height="190" rx="6" fill={i === 2 ? "#f3f1ea" : "#ffd9c5"} />
          {[0, 1, 2, 3, 4, 5].map((r) => (
            <rect key={r} x="18" y={34 + r * 22} width={r % 2 ? 80 : 114} height="7" rx="3.5" fill="#0e1015" opacity={i === 2 ? 0.8 : 0.25} />
          ))}
        </g>
      ))}
      <circle cx="320" cy="200" r="30" fill="var(--lw-lime)" />
      <path d="M306 200l10 10 20-22" fill="none" stroke="#0e1015" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ArtChat() {
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" aria-hidden="true">
      <rect width="400" height="260" fill="#1d3b2f" />
      <rect x="60" y="40" width="190" height="46" rx="23" fill="#f3f1ea" />
      <rect x="150" y="104" width="190" height="46" rx="23" fill="var(--lw-lime)" />
      <rect x="60" y="168" width="140" height="46" rx="23" fill="#f3f1ea" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={228 + i * 16} cy={191} r="5" fill="#1d3b2f" opacity={0.4 + i * 0.25} />
      ))}
    </svg>
  );
}

function ArtLeads() {
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" aria-hidden="true">
      <rect width="400" height="260" fill="#e9e6dc" />
      {Array.from({ length: 48 }, (_, i) => {
        const x = 40 + (i % 12) * 28;
        const y = 50 + Math.floor(i / 12) * 44;
        const hot = [5, 14, 22, 31, 40].includes(i);
        return <circle key={i} cx={x} cy={y} r={hot ? 11 : 6} fill={hot ? "var(--lw-orange)" : "#0e1015"} opacity={hot ? 1 : 0.18} />;
      })}
      <path d="M180 50 L292 94 L208 138 L264 182" fill="none" stroke="var(--lw-orange)" strokeWidth="2" strokeDasharray="5 6" />
    </svg>
  );
}

function ArtSupport() {
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" aria-hidden="true">
      <rect width="400" height="260" fill="#15181f" />
      {Array.from({ length: 30 }, (_, i) => {
        const h = 20 + Math.abs(Math.sin(i * 0.7) * 120) + (i % 3) * 8;
        return <rect key={i} x={30 + i * 11.5} y={130 - h / 2} width="6" height={h} rx="3" fill={i > 18 ? "var(--lw-lime)" : "#f3f1ea"} opacity={i > 18 ? 1 : 0.35} />;
      })}
    </svg>
  );
}

const SYSTEMS = [
  {
    n: "01",
    name: "Invoice desk",
    client: "Wholesale distributor, Pune",
    status: "Live",
    line: "Supplier invoices read, checked and posted to Tally, with a person only for the odd ones.",
    tags: ["Document AI", "Tally", "Gmail"],
    Art: ArtInvoices,
  },
  {
    n: "02",
    name: "Order line",
    client: "Bakery chain, Jaipur",
    status: "Live",
    line: "WhatsApp orders taken, confirmed and sent to the right kitchen, in Hindi or English.",
    tags: ["WhatsApp", "Agents", "Sheets"],
    Art: ArtChat,
  },
  {
    n: "03",
    name: "Lead sorter",
    client: "Property broker, Gurugram",
    status: "Pilot",
    line: "Every enquiry scored and routed in under a minute, with the reasons written down.",
    tags: ["HubSpot", "Scoring", "Slack"],
    Art: ArtLeads,
  },
  {
    n: "04",
    name: "Quiet inbox",
    client: "D2C skincare brand, Mumbai",
    status: "Internal",
    line: "Support replies drafted from order history and policy, sent only after sign-off.",
    tags: ["Support", "Shopify", "Evals"],
    Art: ArtSupport,
  },
] as const;

function Systems() {
  return (
    <section id="systems" aria-labelledby="lw-systems-title" className="mx-auto max-w-[1400px] px-5 py-28 sm:px-10 sm:py-36">
      <SectionHead num="01" label="Selected systems" title={<span id="lw-systems-title">Built, shipped, running.</span>} />
      <ol className="mt-16 border-t border-[var(--lw-line)]">
        {SYSTEMS.map(({ n, name, client, status, line, tags, Art }, i) => (
          <li key={n} data-reveal style={v({ "--d": i % 2 })}>
            <a href="#contact" className="lw-row grid gap-6 border-b border-[var(--lw-line)] py-8 md:grid-cols-12 md:items-center md:py-10">
              <span className="lw-mono text-[12px] text-[var(--lw-muted)] md:col-span-1">{n}</span>
              <div className="md:col-span-6">
                <p className="lw-mono flex items-center gap-3 text-[11.5px] text-[var(--lw-muted)]">
                  {client}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] ${
                      status === "Live" ? "bg-[var(--lw-lime)] text-[#0e1015]" : "border border-[var(--lw-line)]"
                    }`}
                  >
                    {status}
                  </span>
                </p>
                <h3 className="lw-display mt-3 flex items-start gap-3 text-[clamp(2.4rem,5.4vw,4.8rem)]">
                  {name}
                  <svg viewBox="0 0 24 24" className="lw-arrow mt-[0.1em] size-[0.42em] shrink-0 text-[var(--lw-orange)]" aria-hidden="true">
                    <path d="M6 18L18 6M8 6h10v10" fill="none" stroke="currentColor" strokeWidth="2.6" />
                  </svg>
                </h3>
                <p className="mt-4 max-w-[46ch] text-[16.5px] leading-relaxed text-[var(--lw-muted)]">{line}</p>
                <p className="lw-mono mt-4 text-[11px] text-[var(--lw-faint)]">{tags.join(" / ")}</p>
              </div>
              <div className="overflow-hidden rounded-[18px] md:col-span-5">
                <div className="lw-row-art aspect-[400/260]">
                  <Art />
                </div>
              </div>
            </a>
          </li>
        ))}
      </ol>
      <p className="lw-mono mt-6 text-[11px] text-[var(--lw-faint)]">Illustrations, not screenshots. Client names withheld.</p>
    </section>
  );
}

/* ---------- The one rule ---------- */

function Rule() {
  return (
    <section id="rule" aria-labelledby="lw-rule-title" className="border-t border-[var(--lw-line)]">
      <div className="mx-auto max-w-[1400px] px-5 py-28 sm:px-10 sm:py-40">
        <Label>
          <span className="text-[var(--lw-orange)]">02</span> / The one rule
        </Label>
        <h2 id="lw-rule-title" className="lw-display mt-10 max-w-[16ch] text-[clamp(2.8rem,8vw,8rem)]" data-reveal>
          If a person does it twice a day, a machine should do it{" "}
          <span className="text-[var(--lw-orange)]">by Friday.</span>
        </h2>
        <div className="mt-14 grid gap-8 md:grid-cols-12" data-reveal style={v({ "--d": 1 })}>
          <p className="text-[18px] leading-relaxed text-[var(--lw-muted)] md:col-span-5 md:col-start-8">
            We don&apos;t sell AI. We take one boring, repeated job, build a system that does it, put a person where
            judgement matters, and measure it every week. If it doesn&apos;t save real hours, we switch it off.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ---------- Capabilities ---------- */

const CAPS = [
  ["Agents", "Assistants that read, decide and act inside your tools, with limits you set."],
  ["Document intake", "Invoices, forms, KYC and POs turned into clean records, with confidence scores."],
  ["CRM plumbing", "Leads captured, enriched, scored and routed, so nobody copies from email again."],
  ["WhatsApp & email", "Replies, reminders and order updates in the channels your customers already use."],
  ["Reporting", "The Monday numbers, built from live data and sent before you've had coffee."],
  ["Guardrails", "Tests, human sign-off and logs for every run, so you can see what happened and why."],
] as const;

function Capabilities() {
  return (
    <section id="capabilities" aria-labelledby="lw-caps-title" className="border-t border-[var(--lw-line)]">
      <div className="mx-auto max-w-[1400px] px-5 py-28 sm:px-10 sm:py-36">
        <SectionHead num="03" label="Capabilities" title={<span id="lw-caps-title">Six things we build well.</span>} />
        <ul className="mt-16 grid border-l border-t border-[var(--lw-line)] sm:grid-cols-2 lg:grid-cols-3">
          {CAPS.map(([title, text], i) => (
            <li key={title} className="lw-cap border-b border-r border-[var(--lw-line)] p-7 sm:p-9" data-reveal style={v({ "--d": i % 3 })}>
              <span className="lw-cap-num lw-mono text-[12px] text-[var(--lw-faint)]">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-14 text-[1.7rem] font-bold leading-none tracking-[-0.04em]">{title}</h3>
              <p className="mt-3 text-[15.5px] leading-relaxed text-[var(--lw-muted)]">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Process ---------- */

const STEPS = [
  ["Audit", "A week inside your team's day. We list every repeated task and the hours it eats."],
  ["Map", "We pick the one job worth automating first and draw exactly how it should run."],
  ["Build", "Two to four weeks. You see it working on real data from the first Friday."],
  ["Run", "We watch it, tune it and send a short weekly report: runs, saves, misses."],
] as const;

function Process() {
  const ref = useRef<HTMLOListElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <section id="process" aria-labelledby="lw-process-title" className="border-t border-[var(--lw-line)]">
      <div className="mx-auto max-w-[1400px] px-5 py-28 sm:px-10 sm:py-36">
        <SectionHead num="04" label="Process" title={<span id="lw-process-title">Four steps. No surprises.</span>} />
        <div className="relative mt-16">
          <div className="absolute left-0 right-0 top-0 h-[2px] bg-[var(--lw-line)]" aria-hidden="true" />
          <div
            className="absolute left-0 top-0 h-[2px] w-full origin-left bg-[var(--lw-orange)] transition-transform duration-[1800ms] ease-[cubic-bezier(0.23,1,0.32,1)]"
            style={{ transform: `scaleX(${seen ? 1 : 0})` }}
            aria-hidden="true"
          />
          <ol ref={ref} className="grid gap-12 pt-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {STEPS.map(([title, text], i) => (
              <li key={title} data-reveal style={v({ "--d": i })}>
                <span className="lw-mono text-[12px] text-[var(--lw-orange)]">Step {String(i + 1).padStart(2, "0")}</span>
                <h3 className="lw-display mt-5 text-[3.2rem]">{title}</h3>
                <p className="mt-4 max-w-[32ch] text-[16px] leading-relaxed text-[var(--lw-muted)]">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ---------- Lime band ---------- */

function Band() {
  return (
    <section aria-labelledby="lw-band-title" className="bg-[var(--lw-lime)] text-[#0e1015]">
      <div className="mx-auto max-w-[1400px] px-5 py-24 sm:px-10 sm:py-32">
        <p className="lw-mono text-[12px] opacity-70">Experiment / 001</p>
        <h2 id="lw-band-title" className="lw-display mt-8 text-[clamp(3.2rem,11vw,11rem)]" data-reveal>
          Automate.
          <br />
          Automate.
          <br />
          <span className="opacity-40">Go home early.</span>
        </h2>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-6" data-reveal style={v({ "--d": 1 })}>
          <p className="max-w-[40ch] text-[17px] leading-relaxed opacity-80">
            The best automation is the one nobody notices: the work is just done when you look.
          </p>
          <a href="#contact" className="lw-btn lw-mono rounded-full bg-[#0e1015] px-6 py-3.5 text-[12.5px] font-semibold text-[var(--lw-lime)] hover:bg-[#2a2d36]">
            Find your first automation
          </a>
        </div>
      </div>
    </section>
  );
}

/* ---------- Contact and footer ---------- */

function Contact() {
  return (
    <section id="contact" aria-labelledby="lw-contact-title" className="mx-auto max-w-[1400px] px-5 py-28 sm:px-10 sm:py-40">
      <Label>
        <span className="text-[var(--lw-orange)]">05</span> / Get in touch
      </Label>
      <h2 id="lw-contact-title" className="lw-display mt-8 max-w-[14ch] text-[clamp(3rem,9vw,9rem)]" data-reveal>
        Got a task you hate doing?
      </h2>
      <div className="mt-12 grid gap-8 md:grid-cols-12" data-reveal style={v({ "--d": 1 })}>
        <p className="text-[18px] leading-relaxed text-[var(--lw-muted)] md:col-span-5">
          Send us the boring part of your week. We&apos;ll reply within a day with whether we can automate it, roughly
          how, and what it would save.
        </p>
        <div className="flex flex-wrap items-start gap-3 md:col-span-6 md:col-start-7 md:justify-end">
          <Button href="mailto:hello@loopwright.example" primary>
            hello@loopwright.example
          </Button>
          <Button href="#top">Back to top</Button>
        </div>
      </div>
    </section>
  );
}

const FOOTER_COLS = [
  ["01", "Systems", ["Invoice desk", "Order line", "Lead sorter", "Quiet inbox"]],
  ["02", "Capabilities", ["Agents", "Document intake", "CRM plumbing", "Reporting"]],
  ["03", "Studio", ["How we work", "The one rule", "Process", "Weekly reports"]],
  ["04", "Contact", ["hello@loopwright.example", "Bengaluru", "Remote, worldwide"]],
] as const;

function Footer() {
  return (
    <footer className="border-t border-[var(--lw-line)]">
      <div className="mx-auto max-w-[1400px] px-5 pb-10 pt-24 sm:px-10">
        <p className="lw-display text-[clamp(3rem,10vw,10.5rem)]">
          Fewer clicks.
          <br />
          <span className="text-[var(--lw-orange)]">More Fridays.</span>
        </p>
        <div className="mt-20 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {FOOTER_COLS.map(([n, title, links]) => (
            <div key={title}>
              <p className="lw-mono text-[11.5px] text-[var(--lw-muted)]">
                <span className="text-[var(--lw-orange)]">{n}</span> / {title}
              </p>
              <ul className="mt-5 space-y-2 text-[16px]">
                {links.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <ul className="lw-mono mt-20 grid gap-4 border-y border-[var(--lw-line)] py-6 text-[11.5px] text-[var(--lw-muted)] sm:grid-cols-2 lg:grid-cols-4">
          <li>Human sign-off where it matters</li>
          <li>Your data stays in your accounts</li>
          <li>A short report every week</li>
          <li>English and Hindi</li>
        </ul>
        <div className="mt-8 flex flex-col gap-4 text-[13px] text-[var(--lw-faint)] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Loopwright. A fictional studio, made as an example of what OpenDes can build.</p>
          <Link href="/" className="lw-mono text-[11.5px] text-[var(--lw-muted)] underline-offset-4 hover:text-[var(--lw-ink)] hover:underline">
            Made with OpenDes
          </Link>
        </div>
      </div>
    </footer>
  );
}

/* ---------- Page ---------- */

export function AutomationAgencySite() {
  const root = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  // Scroll reveals: only hide things once we know we can show them again.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add("lw-js");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
    );
    el.querySelectorAll("[data-reveal]").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={root} className="lw" data-theme={theme}>
      <a href="#lw-main" className="lw-mono sr-only z-50 bg-[var(--lw-lime)] px-4 py-2 text-[#0e1015] focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Header theme={theme} onTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))} />
      <main id="lw-main">
        <Hero />
        <Marquee />
        <LiveFlow />
        <Systems />
        <Rule />
        <Capabilities />
        <Process />
        <Band />
        <Contact />
      </main>
      <Footer />
      <Link
        href="/"
        className="lw-btn lw-mono fixed bottom-3 right-3 z-50 flex items-center gap-2 rounded-full border border-[var(--lw-line)] bg-[color-mix(in_oklab,var(--lw-bg)_88%,transparent)] px-3 py-1.5 text-[10px] text-[var(--lw-ink)] backdrop-blur-md hover:border-[var(--lw-ink)] sm:bottom-4 sm:right-4 sm:px-3.5 sm:py-2 sm:text-[11px]"
      >
        <span className="size-2 rounded-full bg-[var(--lw-lime)]" aria-hidden="true" />
        <span className="hidden sm:inline">Example site ·</span> Made with OpenDes
      </Link>
    </div>
  );
}
