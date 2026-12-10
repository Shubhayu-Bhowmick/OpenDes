"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";

/*
  Ashlar & Partners, a fictional Indian law firm. An example of the kind of
  site OpenDes aims to build. The firm, its people and its matters are made up.
*/

const v = (vars: Record<string, string | number>) => vars as CSSProperties;

/* ---------- Brand: dressed stone, coursed ---------- */

function Mark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 48" className={className} aria-hidden="true">
      {[
        [2, 2, 22],
        [16, 13, 22],
        [6, 24, 22],
        [16, 35, 22],
      ].map(([x, y, w], i) => (
        <rect key={i} x={x} y={y} width={w} height="9" fill="none" stroke="currentColor" strokeWidth="2" />
      ))}
    </svg>
  );
}

function Logo() {
  return (
    <a href="#top" className="flex items-center gap-3" aria-label="Ashlar and Partners, home">
      <Mark className="h-11 w-9" />
      <span className="text-[19px] leading-[1.05] tracking-[-0.01em] sm:text-[21px]">
        Ashlar
        <br />& Partners
      </span>
    </a>
  );
}

/* ---------- Generated art: skylines in different light (no stock photos) ---------- */

const SKIES = [
  ["#f6c453", "#d9772b", "#2b1d16"],
  ["#9fb6d6", "#5c6f8d", "#141922"],
  ["#bcd6ee", "#8fb4d9", "#e9eef2"],
  ["#d8c3e8", "#7d6aa0", "#1b1626"],
  ["#c9e3b8", "#7ea86a", "#18211a"],
] as const;

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function Skyline({ seed, sky }: { seed: number; sky: number }) {
  const [top, mid, ground] = SKIES[sky % SKIES.length];
  const r = rng(seed);
  const towers: { x: number; w: number; h: number }[] = [];
  let x = -10;
  while (x < 420) {
    const w = 18 + Math.round(r() * 34);
    const h = 40 + Math.round(r() * (r() > 0.85 ? 190 : 110));
    towers.push({ x, w, h });
    x += w + 2 + Math.round(r() * 8);
  }
  const lightGround = sky === 2;
  return (
    <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMax slice" className="as-card-art block h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={mid} />
        </linearGradient>
      </defs>
      <rect width="400" height="250" fill={`url(#sky-${seed})`} />
      <circle cx={80 + (seed % 5) * 50} cy={70} r={sky === 0 ? 34 : 0} fill="#fff3c4" opacity="0.8" />
      {towers.map((t, i) => (
        <g key={i}>
          <rect x={t.x} y={250 - t.h} width={t.w} height={t.h} fill={lightGround ? "#7d8fa3" : ground} opacity={0.75 + (i % 3) * 0.08} />
          {Array.from({ length: Math.floor(t.h / 14) }, (_, j) => (
            <rect key={j} x={t.x + 4} y={250 - t.h + 6 + j * 14} width={t.w - 8} height="2" fill={lightGround ? "#dfe8f1" : top} opacity="0.25" />
          ))}
        </g>
      ))}
    </svg>
  );
}

/* ---------- Header ---------- */

const NAV = [
  ["Practices", "#practices"],
  ["Insights", "#latest"],
  ["People", "#people"],
  ["Offices", "#offices"],
  ["About", "#matter"],
] as const;

function Header() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="bg-[var(--as-black)]">
        <p className="mx-auto max-w-[1440px] px-5 py-4 text-[14px] tracking-[0.01em] text-[var(--as-muted)] sm:px-16 sm:text-[15px]">
          Ashlar now advises from Bengaluru, alongside Mumbai and New Delhi.{" "}
          <a href="#offices" className="text-[var(--as-ink)] underline underline-offset-4 hover:text-[var(--as-lime)]">
            Read the announcement
          </a>
        </p>
      </div>
      <header className="sticky top-0 z-40 bg-[color-mix(in_oklab,var(--as-bg)_92%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex h-[92px] max-w-[1440px] items-center justify-between px-5 sm:px-16">
          <Logo />
          <nav aria-label="Main" className="hidden items-center gap-10 lg:flex">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="as-link text-[18px] tracking-[0.01em]">
                {label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-5">
            <a href="#practices" aria-label="Search the firm" className="hover:text-[var(--as-lime)]">
              <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
                <circle cx="10" cy="10" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M15 15l6 6" stroke="currentColor" strokeWidth="2" />
              </svg>
            </a>
            <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="as-menu" aria-label="Menu" className="hover:text-[var(--as-lime)]">
              <svg viewBox="0 0 28 20" className="h-5 w-7" aria-hidden="true">
                <path d={open ? "M4 2l20 16M4 18L24 2" : "M0 5h28M8 15h20"} stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
          </div>
        </div>
        {open ? (
          <nav id="as-menu" aria-label="Menu" className="border-t border-[var(--as-line)] px-5 pb-10 pt-6 sm:px-16">
            {NAV.map(([label, href], i) => (
              <a key={href} href={href} onClick={() => setOpen(false)} className="as-fade as-statement block py-2 text-[clamp(2rem,5vw,3.6rem)] hover:text-[var(--as-lime)]" style={v({ "--i": i - 6 })}>
                {label}
              </a>
            ))}
          </nav>
        ) : null}
      </header>
    </>
  );
}

/* ---------- Hero ---------- */

function Hero() {
  const lines = ["We advise the companies building", "India's next decade, and stand", "beside them when it gets hard."];
  return (
    <section id="top" aria-labelledby="as-hero-title" className="mx-auto max-w-[1440px] px-5 pb-24 pt-20 sm:px-16 sm:pb-32 sm:pt-36">
      <h1 id="as-hero-title" className="as-statement max-w-[22ch] text-[clamp(2.3rem,5.4vw,5.6rem)] sm:max-w-none">
        {/* Set line by line on wide screens; one flowing sentence on phones. */}
        <span className="block sm:hidden">
          <span className="as-line">
            <span>{lines.join(" ")}</span>
          </span>
        </span>
        <span className="hidden sm:block">
          {lines.map((line, i) => (
            <span key={line} className="as-line" style={v({ "--i": i })}>
              <span>{line}</span>
            </span>
          ))}
        </span>
      </h1>
      <div className="as-fade mt-14 flex flex-wrap items-center gap-8" style={v({ "--i": 0 })}>
        <a href="#practices" className="as-btn inline-flex items-center border-2 border-[var(--as-lime)] px-12 py-5 text-[20px]">
          What we do
        </a>
        <p className="max-w-[34ch] text-[16px] text-[var(--as-muted)]">
          Corporate, disputes, regulatory and tax. Mumbai, New Delhi and Bengaluru.
        </p>
      </div>
    </section>
  );
}

/* ---------- See the latest ---------- */

const LATEST = [
  { tag: "Insight", title: "What the new data rules mean for consumer apps, in plain language", date: "4 Dec 2026", sky: 0 },
  { tag: "Deal", title: "Ashlar advises Vahan Mobility on its Series D", date: "28 Nov 2026", sky: 1 },
  { tag: "Event", title: "Founders' breakfast: raising in 2027, Bengaluru", date: "17 Jan 2027", sky: 2 },
  { tag: "Insight", title: "GST on cross-border software: five questions boards are asking", date: "12 Nov 2026", sky: 3 },
  { tag: "Deal", title: "Acquisition of Neeli Foods by a listed FMCG group", date: "2 Nov 2026", sky: 4 },
];

function Latest() {
  const scroller = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const update = () => {
    const el = scroller.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  };
  const nudge = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    const card = el.querySelector("li");
    el.scrollBy({ left: dir * ((card?.clientWidth ?? 400) + 32), behavior: "smooth" });
  };
  return (
    <section id="latest" aria-labelledby="as-latest-title" className="mx-auto max-w-[1440px] px-5 sm:px-16">
      <div className="border-t border-[var(--as-line)] pt-16 sm:pt-20">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,320px)_1fr] lg:gap-14">
          <div data-reveal>
            <h2 id="as-latest-title" className="text-[clamp(2.2rem,3.4vw,3.2rem)] font-[560] tracking-[-0.025em]">
              See the latest
            </h2>
            <p className="mt-4 max-w-[30ch] text-[16px] text-[var(--as-muted)]">Notes from our lawyers, recent deals and what&apos;s coming up.</p>
            <div className="mt-8 flex gap-2">
              {([-1, 1] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => nudge(dir)}
                  disabled={dir === -1 ? edge.start : edge.end}
                  aria-label={dir === -1 ? "Previous" : "Next"}
                  className="grid size-12 place-items-center border border-[var(--as-line)] transition-colors hover:border-[var(--as-lime)] hover:text-[var(--as-lime)] disabled:opacity-30 disabled:hover:border-[var(--as-line)] disabled:hover:text-inherit"
                >
                  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
                    <path d={dir === -1 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} fill="none" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </button>
              ))}
            </div>
          </div>
          <ul ref={scroller} onScroll={update} className="as-scroller -mr-5 flex gap-8 overflow-x-auto pb-4 pr-5 sm:-mr-16 sm:pr-16" data-reveal style={v({ "--d": 1 })}>
            {LATEST.map((item, i) => (
              <li key={item.title} className="w-[78vw] shrink-0 sm:w-[400px]">
                <a href="#latest" className="as-card block">
                  <div className="aspect-[16/10] overflow-hidden">
                    <Skyline seed={i * 37 + 11} sky={item.sky} />
                  </div>
                  <p className="mt-5 text-[13px] font-semibold uppercase tracking-[0.1em] text-[var(--as-lime)]">{item.tag}</p>
                  <h3 className="mt-2 text-[21px] leading-snug tracking-[-0.01em]">{item.title}</h3>
                  <p className="mt-3 flex items-center gap-2 text-[14px] text-[var(--as-muted)]">
                    {item.date}
                    <span className="as-arrow" aria-hidden="true">
                      →
                    </span>
                  </p>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------- Featured matter ---------- */

function Matter() {
  const facts = [
    ["Client", "Vahan Mobility"],
    ["Sector", "Electric two-wheelers"],
    ["Our role", "Lead counsel to the company"],
    ["Team", "14 lawyers, three offices"],
    ["Closed", "November 2026"],
  ];
  return (
    <section id="matter" aria-labelledby="as-matter-title" className="mx-auto max-w-[1440px] px-5 py-28 sm:px-16 sm:py-36">
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="aspect-[4/5] overflow-hidden lg:col-span-6" data-reveal>
          <Skyline seed={303} sky={0} />
        </div>
        <div className="flex flex-col justify-center lg:col-span-6" data-reveal style={v({ "--d": 1 })}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-[var(--as-lime)]">Featured matter</p>
          <h2 id="as-matter-title" className="as-statement mt-5 text-[clamp(2rem,3.6vw,3.6rem)]">
            Taking an electric scooter maker from 40 people to a ₹1,850 crore raise.
          </h2>
          <dl className="mt-10 border-t border-[var(--as-line)]">
            {facts.map(([k, val]) => (
              <div key={k} className="grid grid-cols-[140px_1fr] gap-4 border-b border-[var(--as-line)] py-4 text-[17px]">
                <dt className="text-[var(--as-muted)]">{k}</dt>
                <dd>{val}</dd>
              </div>
            ))}
          </dl>
          <a href="#latest" className="as-card mt-8 inline-flex items-center gap-2 self-start text-[18px] text-[var(--as-lime)]">
            <span className="as-link">Read about the deal</span>
            <span className="as-arrow" aria-hidden="true">
              →
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}

/* ---------- Practices ---------- */

const PRACTICES = [
  ["Corporate and M&A", "Acquisitions, joint ventures and restructurings, from first term sheet to post-closing."],
  ["Venture capital", "Fundraises for founders and investments for funds, at every stage."],
  ["Disputes", "Commercial litigation and arbitration before courts and tribunals across India."],
  ["Data and privacy", "Compliance programmes, breach response and advice on new data rules."],
  ["Tax", "Direct and indirect tax planning, controversy and GST advisory."],
  ["Employment", "Hiring, ESOPs, policies, investigations and exits, handled with care."],
  ["Real estate", "Land, leases, development agreements and title diligence."],
  ["Banking and finance", "Lending, debt raises and regulatory advice for lenders and borrowers."],
] as const;

function Practices() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="practices" aria-labelledby="as-practices-title" className="bg-[var(--as-black)]">
      <div className="mx-auto max-w-[1440px] px-5 py-28 sm:px-16 sm:py-36">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4" data-reveal>
            <h2 id="as-practices-title" className="text-[clamp(2.2rem,3.4vw,3.2rem)] font-[560] tracking-[-0.025em]">
              What we do
            </h2>
            <p className="mt-4 max-w-[32ch] text-[17px] leading-relaxed text-[var(--as-muted)]">
              Eight practices, one team. Most of our work crosses at least two of them.
            </p>
          </div>
          <ul className="border-t border-[var(--as-line)] lg:col-span-8">
            {PRACTICES.map(([name, text], i) => {
              const isOpen = open === i;
              return (
                <li key={name} className="border-b border-[var(--as-line)]" data-reveal style={v({ "--d": i % 4 })}>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="as-row flex w-full items-center gap-6 py-6 text-left"
                  >
                    <span className="w-8 text-[14px] tabular-nums text-[var(--as-faint)]">{String(i + 1).padStart(2, "0")}</span>
                    <span className={`as-row-title flex-1 text-[clamp(1.4rem,2.4vw,2.1rem)] tracking-[-0.02em] ${isOpen ? "text-[var(--as-lime)]" : ""}`}>{name}</span>
                    <span className="as-arrow text-[22px] text-[var(--as-lime)]" aria-hidden="true">
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>
                  <div className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]" style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}>
                    <p className="overflow-hidden pl-14 text-[17px] leading-relaxed text-[var(--as-muted)]">
                      <span className="block max-w-[52ch] pb-7">{text}</span>
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------- Numbers ---------- */

function Numbers() {
  const stats = [
    ["1998", "Founded in Mumbai"],
    ["120", "Lawyers"],
    ["3", "Offices in India"],
    ["6", "Languages we work in"],
  ];
  return (
    <section aria-label="The firm in numbers" className="mx-auto max-w-[1440px] px-5 py-24 sm:px-16">
      <ul className="grid grid-cols-2 gap-y-12 border-y border-[var(--as-line)] py-14 lg:grid-cols-4">
        {stats.map(([n, label], i) => (
          <li key={label} data-reveal style={v({ "--d": i })}>
            <p className="text-[clamp(3rem,6vw,5.5rem)] font-[400] leading-none tracking-[-0.04em] tabular-nums">{n}</p>
            <p className="mt-3 text-[16px] text-[var(--as-muted)]">{label}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- People ---------- */

const PEOPLE = [
  ["Radhika Ashar", "Managing partner", "Corporate and M&A", "Mumbai"],
  ["Vikram Sethi", "Partner", "Disputes", "New Delhi"],
  ["Ananya Rao", "Partner", "Venture capital", "Bengaluru"],
  ["Farhan Kidwai", "Partner", "Tax", "Mumbai"],
] as const;

function People() {
  return (
    <section id="people" aria-labelledby="as-people-title" className="mx-auto max-w-[1440px] px-5 py-24 sm:px-16 sm:py-32">
      <div className="flex flex-wrap items-end justify-between gap-6" data-reveal>
        <h2 id="as-people-title" className="text-[clamp(2.2rem,3.4vw,3.2rem)] font-[560] tracking-[-0.025em]">
          The people you&apos;ll work with
        </h2>
        <a href="#people" className="as-card inline-flex items-center gap-2 text-[17px]">
          <span className="as-link">All 120 lawyers</span>
          <span className="as-arrow" aria-hidden="true">
            →
          </span>
        </a>
      </div>
      <ul className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {PEOPLE.map(([name, role, practice, office], i) => {
          const initials = name
            .split(" ")
            .map((p) => p[0])
            .join("");
          return (
            <li key={name} data-reveal style={v({ "--d": i })}>
              <div className="as-card relative grid aspect-[4/5] place-items-center overflow-hidden bg-[#232323]">
                <div className="as-card-art absolute inset-0 opacity-50">
                  <Skyline seed={i * 91 + 7} sky={(i + 1) % 5} />
                </div>
                <span className="relative grid size-28 place-items-center rounded-full bg-[var(--as-bg)] text-[2.4rem] tracking-[-0.03em] ring-1 ring-white/20">{initials}</span>
              </div>
              <h3 className="mt-5 text-[21px] tracking-[-0.01em]">{name}</h3>
              <p className="mt-1 text-[15px] text-[var(--as-muted)]">
                {role}, {practice}
                <br />
                {office}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- Offices, with the time where each one is ---------- */

const OFFICES = [
  { city: "Mumbai", address: "Level 14, Ashlar House, Lower Parel", tz: "Asia/Kolkata" },
  { city: "New Delhi", address: "B-21, Defence Colony", tz: "Asia/Kolkata" },
  { city: "Bengaluru", address: "3rd Floor, 80 Feet Road, Indiranagar", tz: "Asia/Kolkata" },
  { city: "Singapore desk", address: "With our partner firm, Raffles Place", tz: "Asia/Singapore" },
  { city: "London desk", address: "With our partner firm, Holborn", tz: "Europe/London" },
];

function localTime(tz: string, now: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const hour = Number(get("hour"));
  const weekend = ["Sat", "Sun"].includes(get("weekday"));
  return { time: `${get("hour")}:${get("minute")}`, open: !weekend && hour >= 9 && hour < 19 };
}

function Offices() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(new Date()), 0);
    const t = setInterval(() => setNow(new Date()), 15_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  return (
    <section id="offices" aria-labelledby="as-offices-title" className="mx-auto max-w-[1440px] px-5 py-24 sm:px-16 sm:py-32">
      <div className="border-t border-[var(--as-line)] pt-16">
        <h2 id="as-offices-title" className="text-[clamp(2.2rem,3.4vw,3.2rem)] font-[560] tracking-[-0.025em]" data-reveal>
          Where to find us
        </h2>
        <ul className="mt-12 grid gap-px bg-[var(--as-line)] sm:grid-cols-2 lg:grid-cols-5">
          {OFFICES.map((o, i) => {
            const t = now ? localTime(o.tz, now) : null;
            return (
              <li key={o.city} className="bg-[var(--as-bg)] p-6 pr-8" data-reveal style={v({ "--d": i })}>
                <p className="text-[clamp(2.4rem,3.6vw,3rem)] font-[400] leading-none tracking-[-0.04em] tabular-nums">{t ? t.time : "--:--"}</p>
                <p className="mt-2 flex items-center gap-2 text-[13px] text-[var(--as-muted)]">
                  <span className={`size-2 rounded-full ${t?.open ? "bg-[var(--as-lime)]" : "bg-[var(--as-faint)]"}`} aria-hidden="true" />
                  {t ? (t.open ? "Open now" : "Closed now") : "Local time"}
                </p>
                <h3 className="mt-8 text-[20px]">{o.city}</h3>
                <p className="mt-1 text-[15px] leading-snug text-[var(--as-muted)]">{o.address}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Newsletter ---------- */

function Brief() {
  const [sent, setSent] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
  };
  return (
    <section aria-labelledby="as-brief-title" className="bg-[var(--as-lime)] text-black">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-20 sm:px-16 lg:grid-cols-2 lg:items-end">
        <div data-reveal>
          <h2 id="as-brief-title" className="as-statement text-[clamp(2.2rem,4vw,3.8rem)]">
            The Brief. One email a month on what changed in Indian business law.
          </h2>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row" data-reveal style={v({ "--d": 1 })}>
          {sent ? (
            <p role="status" className="text-[20px]">
              Thank you. This is an example site, so no email was sent.
            </p>
          ) : (
            <>
              <label htmlFor="as-email" className="sr-only">
                Your email
              </label>
              <input id="as-email" type="email" required placeholder="you@company.com" className="min-w-0 flex-1 border-2 border-black bg-transparent px-5 py-4 text-[18px] text-black outline-none placeholder:text-black/50 focus:bg-white/40" />
              <button type="submit" className="bg-black px-8 py-4 text-[18px] text-[var(--as-lime)] transition-transform active:scale-[0.98]">
                Sign up
              </button>
            </>
          )}
        </form>
      </div>
    </section>
  );
}

/* ---------- Footer and the Bar Council notice ---------- */

function Footer() {
  const cols = [
    ["Practices", PRACTICES.slice(0, 5).map(([n]) => n)],
    ["Insights", ["The Brief", "Deals", "Events", "Press"]],
    ["Firm", ["About", "People", "Careers", "Pro bono"]],
    ["Offices", OFFICES.map((o) => o.city)],
  ] as const;
  return (
    <footer className="bg-[var(--as-black)]">
      <div className="mx-auto max-w-[1440px] px-5 pb-10 pt-20 sm:px-16">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo />
            <p className="mt-6 max-w-[34ch] text-[15px] leading-relaxed text-[var(--as-muted)]">
              Ashlar: a stone cut square so the wall above it stays true. We try to do the same work for our clients.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 lg:col-span-8">
            {cols.map(([title, links]) => (
              <div key={title}>
                <p className="text-[15px] font-semibold">{title}</p>
                <ul className="mt-4 space-y-2 text-[15px] text-[var(--as-muted)]">
                  {links.map((l) => (
                    <li key={l}>
                      <span className="as-link cursor-default">{l}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-16 max-w-[90ch] text-[13px] leading-relaxed text-[var(--as-faint)]">
          Under the rules of the Bar Council of India, law firms may not advertise or solicit work. This website is for
          information only and is not legal advice. Reading it does not create a lawyer–client relationship.
        </p>
        <div className="mt-8 flex flex-col gap-3 border-t border-[var(--as-line)] pt-6 text-[13px] text-[var(--as-faint)] sm:flex-row sm:justify-between">
          <p>© 2026 Ashlar & Partners. A fictional firm, made as an example of what OpenDes can build.</p>
          <Link href="/" className="as-link self-start text-[var(--as-muted)]">
            Made with OpenDes
          </Link>
        </div>
      </div>
    </footer>
  );
}

function Notice() {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <aside aria-label="Disclaimer" className="as-notice fixed inset-x-3 bottom-3 z-50 border sm:inset-x-auto sm:bottom-4 sm:right-4 sm:max-w-[380px] border-[var(--as-line)] bg-[#0d0d0d] p-6 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">
      <p className="text-[15px] font-semibold">Before you read on</p>
      <p className="mt-2 text-[14px] leading-relaxed text-[var(--as-muted)]">
        Indian law firms can&apos;t advertise. By continuing, you confirm you&apos;re looking for information about us of
        your own accord, and that nothing here is legal advice.
      </p>
      <button type="button" onClick={() => setShown(false)} className="as-btn mt-5 border-2 border-[var(--as-lime)] px-6 py-2.5 text-[15px]">
        I understand
      </button>
    </aside>
  );
}

/* ---------- Page ---------- */

export function LawFirmSite() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add("as-js");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    el.querySelectorAll("[data-reveal]").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={root} className="as">
      <a href="#as-main" className="sr-only z-50 bg-[var(--as-lime)] px-4 py-2 text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Header />
      <main id="as-main">
        <Hero />
        <Latest />
        <Matter />
        <Practices />
        <Numbers />
        <People />
        <Offices />
        <Brief />
      </main>
      <Footer />
      <Notice />
      <Link
        href="/"
        className="fixed bottom-3 left-3 z-30 flex items-center gap-2 border border-[var(--as-line)] bg-black/85 px-3.5 py-2 text-[12px] text-white backdrop-blur-md transition-colors hover:border-[var(--as-lime)]"
      >
        <span className="size-2 bg-[var(--as-lime)]" aria-hidden="true" />
        <span className="hidden sm:inline">Example site ·</span> Made with OpenDes
      </Link>
    </div>
  );
}
