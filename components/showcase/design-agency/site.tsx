"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";

/*
  Bindu, a fictional design studio in Bengaluru. An example of the kind of
  site OpenDes aims to build. The studio, its clients and work are made up.
*/

const v = (vars: Record<string, string | number>) => vars as CSSProperties;
// Round trig results so server and browser render identical numbers.
const r2 = (n: number) => Math.round(n * 100) / 100;

/* ---------- Brand ---------- */

function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline text-[30px] font-[900] italic leading-none tracking-[-0.06em] text-[#191919] ${className}`}>
      b<span className="relative">ı<span className="absolute left-[78%] top-[0.06em] size-[0.24em] -translate-x-1/2 rounded-full bg-[var(--bd-coral)]" /></span>ndu
    </span>
  );
}

/* ---------- Nav: colour blocks ---------- */

const MENU = [
  ["Work", "#work"],
  ["Services", "#services"],
  ["How we work", "#how"],
  ["Studio", "#studio"],
  ["Say hello", "#hello"],
] as const;

function Nav() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const block = "bd-block flex h-[52px] items-center px-5 text-[16px] font-medium text-[#191919] sm:h-[58px] sm:px-7 sm:text-[17px]";
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 flex justify-center px-2 pt-2">
        <nav aria-label="Main" className="flex gap-[3px]">
          <a href="#top" aria-label="Bindu, home" className={`${block} bg-[var(--bd-cream)]`}>
            <Wordmark />
          </a>
          <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="bd-menu" className={`${block} gap-3 bg-[var(--bd-cream)]`}>
            <span className="flex flex-col gap-[5px]" aria-hidden="true">
              <span className="h-[2px] w-5 bg-current" />
              <span className="h-[2px] w-5 bg-current" />
            </span>
            Menu
          </button>
          <a href="#work" className={`${block} hidden bg-[var(--bd-sage)] sm:flex`}>
            Work
          </a>
          <a href="#hello" className={`${block} bg-[var(--bd-lilac)]`}>
            <span className="sm:hidden">Hello</span>
            <span className="hidden sm:inline">Start a project</span>
          </a>
        </nav>
      </header>

      {open ? (
        <div id="bd-menu" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col bg-[var(--bd-lilac)] p-6 text-[#191919] sm:p-10">
          <div className="flex items-center justify-between">
            <Wordmark />
            <button type="button" onClick={() => setOpen(false)} className="bd-block rounded-full bg-[#191919] px-5 py-3 text-[15px] font-medium text-[var(--bd-cream)]" autoFocus>
              Close
            </button>
          </div>
          <ul className="mt-auto space-y-1">
            {MENU.map(([label, href], i) => (
              <li key={href}>
                <a href={href} onClick={() => setOpen(false)} className="bd-huge bd-rise block text-[clamp(3rem,10vw,8rem)] hover:italic" style={v({ "--i": i })}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-10 text-[15px]">hello@bindu.example · Indiranagar, Bengaluru</p>
        </div>
      ) : null}
    </>
  );
}

/* ---------- Hero ---------- */

const AUDIENCE = ["Founders", "Cafés", "D2C brands", "Clinics", "Studios"];

function RotatingWord() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % AUDIENCE.length), 2000);
    return () => clearInterval(t);
  }, []);
  // The active word sits on the baseline; the ones before it stack faded above.
  return (
    <span className="relative inline-block h-[1.25em] w-[6.5em] text-left align-bottom">
      <span className="bd-words absolute inset-x-0 bottom-0" style={{ transform: `translateY(${(AUDIENCE.length - 1 - i) * 1.25}em)` }}>
        {AUDIENCE.map((word, n) => (
          <span
            key={word}
            className="bd-word block h-[1.25em]"
            style={{ color: n === i ? "var(--bd-lilac)" : "var(--bd-muted)", opacity: n === i ? 1 : n < i ? 0.45 - (i - n) * 0.12 : 0 }}
          >
            {word}
          </span>
        ))}
      </span>
      <span className="sr-only">founders, cafés, D2C brands, clinics and studios</span>
    </span>
  );
}

function Ball({ c, size, x, y, delay = "0s" }: { c: string; size: number; x: number; y: number; delay?: string }) {
  return <span className="bd-ball bd-float" style={{ ...v({ "--c": c, "--delay": delay }), width: size, height: size, left: x, top: y }} />;
}

function Clay() {
  return (
    <>
      {/* A pebble pair, lilac and coral, top left. */}
      <div aria-hidden="true" className="bd-pop absolute -left-6 top-[74%] h-[180px] w-[180px] scale-[0.55] sm:left-[9%] sm:top-[16%] sm:scale-100" style={v({ "--i": 1 })}>
        <Ball c="#cfc3ff" size={130} x={0} y={20} />
        <Ball c="#ff8a6a" size={70} x={110} y={0} delay="-2s" />
      </div>
      {/* A flower of mustard spheres, right. */}
      <div aria-hidden="true" className="bd-pop absolute right-[-30px] top-[44%] h-[190px] w-[190px] scale-[0.55] sm:right-[7%] sm:top-[12%] sm:scale-90" style={v({ "--i": 2 })}>
        <div className="bd-spin absolute inset-0">
          {[0, 72, 144, 216, 288].map((deg) => (
            <span
              key={deg}
              className="bd-ball"
              style={{
                ...v({ "--c": "#e8b54a" }),
                width: 78,
                height: 78,
                left: r2(56 + Math.cos((deg * Math.PI) / 180) * 54),
                top: r2(56 + Math.sin((deg * Math.PI) / 180) * 54),
              }}
            />
          ))}
          <span className="bd-ball" style={{ ...v({ "--c": "#a9d49e" }), width: 60, height: 60, left: 65, top: 65 }} />
        </div>
      </div>
    </>
  );
}

function WorkCard({ label, className, children, i, r }: { label: string; className: string; children: ReactNode; i: number; r: number }) {
  return (
    <div className={`bd-pop absolute ${className}`} style={v({ "--i": i + 3 })}>
      <div className="bd-float relative" style={v({ "--r": `${r}deg`, "--delay": `${-i * 1.7}s` })}>
        <div className="overflow-hidden rounded-[10px] bg-[var(--bd-bg-2)] p-3 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]">{children}</div>
        <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[var(--bd-mustard)] px-4 py-1.5 text-[14px] font-semibold text-[#191919] shadow-lg">
          {label}
        </span>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section id="top" aria-labelledby="bd-hero-title" className="relative overflow-hidden pb-10 pt-36 sm:pt-44">
      <svg aria-hidden="true" viewBox="0 0 1000 1000" className="bd-spin pointer-events-none absolute left-1/2 top-[8%] w-[150vw] max-w-[1500px] -translate-x-1/2 [animation-duration:140s]">
        {[480, 380, 280, 180].map((r) => (
          <circle key={r} cx="500" cy="500" r={r} fill="none" stroke="rgba(241,240,232,0.14)" strokeDasharray="2 9" strokeWidth="2" />
        ))}
      </svg>
      <Clay />

      <div className="relative mx-auto max-w-[1300px] px-4 text-center">
        <p className="bd-rise text-[clamp(1.05rem,1.8vw,1.4rem)] font-medium" style={v({ "--i": 0 })}>
          Brand, motion and web for <RotatingWord />
        </p>
        <h1 id="bd-hero-title" className="bd-huge mt-4 text-[clamp(3.4rem,12.5vw,12.5rem)]">
          <span className="bd-rise" style={v({ "--i": 1 })}>
            Design that
          </span>
          <br />
          <span className="bd-rise" style={v({ "--i": 2 })}>
            sticks.
          </span>
        </h1>

        {/* Floating work, over the headline on wide screens and in a row on phones. */}
        <div className="relative mx-auto mt-8 h-[300px] max-w-[1100px] sm:-mt-[4.5vw] sm:h-[360px]">
          <WorkCard label="Identity · 4:5" className="left-[2%] top-[10%] w-[44%] sm:left-[12%] sm:top-[8%] sm:w-[22%]" i={0} r={-3}>
            <div className="aspect-[4/5] rounded-[6px] bg-[#2d6a4f] p-3 text-left">
              <p className="text-[clamp(14px,2vw,22px)] font-[800] leading-[0.9] text-[#f1e3c6]">KAAPI
                <br />
                KULTURE</p>
              <span className="mt-[18%] block aspect-square w-[55%] rounded-full border-[6px] border-[#f1e3c6]" />
            </div>
          </WorkCard>
          <WorkCard label="Motion · 9:16" className="right-[2%] top-0 w-[40%] sm:left-[52%] sm:right-auto sm:-top-[6%] sm:w-[18%]" i={1} r={2}>
            <div className="relative aspect-[9/16] overflow-hidden rounded-[6px] bg-[var(--bd-lilac)]">
              <span className="absolute left-[12%] top-[10%] text-[clamp(26px,4vw,46px)] font-[800] leading-[0.85] text-[#191919]">
                6
                <br />
                JUN
              </span>
              <span className="bd-ball bd-float absolute bottom-[12%] right-[10%] size-[46%]" style={v({ "--c": "#ff8a6a" })} />
            </div>
          </WorkCard>
          <WorkCard label="Web · Live" className="bottom-0 left-[28%] hidden w-[16%] sm:block sm:left-[80%] sm:top-[40%]" i={2} r={4}>
            <div className="aspect-[3/4] rounded-[6px] bg-gradient-to-br from-[#ff8a6a] via-[#e8b54a] to-[#6b4cff] p-3">
              <div className="h-full rounded-[4px] bg-[var(--bd-cream)] p-2 text-left text-[#191919]">
                <p className="text-[clamp(16px,2.2vw,30px)] font-[700] leading-none tabular-nums">214</p>
                <p className="mt-2 text-[clamp(16px,2.2vw,30px)] font-[700] leading-none tabular-nums">36</p>
              </div>
            </div>
          </WorkCard>
        </div>
      </div>
    </section>
  );
}

/* ---------- Signature: one brand, every format ---------- */

type Format = "9:16" | "4:5" | "1:1" | "16:9";
const FORMATS: { id: Format; w: number; ratio: string; icon: [number, number] }[] = [
  { id: "9:16", w: 230, ratio: "9 / 16", icon: [9, 16] },
  { id: "4:5", w: 300, ratio: "4 / 5", icon: [12, 15] },
  { id: "1:1", w: 330, ratio: "1 / 1", icon: [14, 14] },
  { id: "16:9", w: 560, ratio: "16 / 9", icon: [18, 10] },
];
// Where each part of the poster sits in each format (percent of the poster, sizes in cqw).
const LAYOUT: Record<Format, { title: [number, number, number]; cup: [number, number, number]; tag: [number, number] }> = {
  "9:16": { title: [8, 7, 17], cup: [50, 66, 66], tag: [8, 42] },
  "4:5": { title: [8, 8, 15], cup: [64, 64, 56], tag: [8, 40] },
  "1:1": { title: [8, 10, 13], cup: [70, 62, 48], tag: [8, 50] },
  "16:9": { title: [6, 16, 9.5], cup: [76, 50, 30], tag: [6, 66] },
};

function Cup() {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full" aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="#f1e3c6" />
      <circle cx="60" cy="60" r="40" fill="#6f4a2f" />
      <path d="M38 60c8-10 18 10 26 0s16 10 20 0" fill="none" stroke="#f1e3c6" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function Formats() {
  const [format, setFormat] = useState<Format>("4:5");
  const f = FORMATS.find((x) => x.id === format)!;
  const l = LAYOUT[format];
  return (
    <section aria-labelledby="bd-formats-title" className="relative mx-auto max-w-[1300px] px-4 pb-28 pt-10 sm:pt-20">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div data-reveal className="text-center lg:text-left">
          <h2 id="bd-formats-title" className="bd-huge text-[clamp(2.6rem,6vw,5.4rem)]">
            One brand.
            <br />
            <span className="text-[var(--bd-sage)]">Every format.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-[42ch] text-[18px] leading-relaxed text-[var(--bd-muted)] lg:mx-0">
            We design systems, not one-off posts. Pick a size and watch a real client layout rearrange itself. That&apos;s
            what you get from us: work that holds together everywhere it goes.
          </p>
          <p className="mt-10 text-[18px] font-medium">Canvas</p>
          <div role="radiogroup" aria-label="Canvas size" className="mt-3 inline-flex gap-1.5">
            {FORMATS.map((x) => {
              const active = x.id === format;
              return (
                <button
                  key={x.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setFormat(x.id)}
                  className={`bd-block flex w-[66px] flex-col items-center gap-1.5 rounded-[10px] py-2.5 text-[13px] ${
                    active ? "bg-[var(--bd-lilac)] text-[#191919]" : "bg-[var(--bd-bg-2)] text-[var(--bd-muted)] hover:text-[var(--bd-ink)]"
                  }`}
                >
                  <span className="rounded-[3px] border-2 border-current" style={{ width: x.icon[0] * 1.2, height: x.icon[1] * 1.2 }} />
                  {x.id}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-h-[460px] items-center justify-center" data-reveal style={v({ "--d": 2 })}>
          <div
            className="bd-canvas relative max-w-full overflow-hidden rounded-[14px] bg-[#2d6a4f] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)] [container-type:inline-size]"
            style={{ width: f.w, aspectRatio: f.ratio }}
            role="img"
            aria-label={`A Kaapi Kulture coffee poster laid out for ${format}`}
          >
            <p
              className="absolute font-[800] uppercase leading-[0.86] tracking-[-0.04em] text-[#f1e3c6]"
              style={{ left: `${l.title[0]}%`, top: `${l.title[1]}%`, fontSize: `${l.title[2]}cqw` }}
            >
              Kaapi
              <br />
              Kulture
            </p>
            <span
              className="absolute rounded-full bg-[var(--bd-mustard)] px-[3cqw] py-[1.2cqw] text-[3.4cqw] font-semibold text-[#191919]"
              style={{ left: `${l.tag[0]}%`, top: `${l.tag[1]}%` }}
            >
              Filter coffee, since 1987
            </span>
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${l.cup[0]}%`, top: `${l.cup[1]}%`, width: `${l.cup[2]}cqw`, height: `${l.cup[2]}cqw` }}
            >
              <div className="bd-spin h-full w-full [animation-duration:18s]">
                <Cup />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Studio story ---------- */

function Studio() {
  return (
    <section id="studio" aria-labelledby="bd-studio-title" className="mx-auto max-w-[1300px] px-4 py-24 sm:py-32">
      <div className="grid gap-12 lg:grid-cols-12">
        <h2 id="bd-studio-title" className="bd-huge text-[clamp(2.4rem,5vw,4.4rem)] lg:col-span-5" data-reveal>
          So what&apos;s Bindu about?
        </h2>
        <div className="lg:col-span-6 lg:col-start-7" data-reveal style={v({ "--d": 1 })}>
          <p className="text-[clamp(1.2rem,1.8vw,1.5rem)] leading-[1.45]">
            Bindu is the dot where an idea starts. We&apos;re a small studio in Bengaluru that makes brands, motion and
            websites for people who&apos;d rather be remembered than blend in.
          </p>
          <p className="mt-6 text-[17px] leading-relaxed text-[var(--bd-muted)]">
            Meera draws, Kabir codes, and between us we&apos;ve learned that a brand works best when the logo, the
            Instagram post and the checkout page all feel like the same person talking.
          </p>
          <div className="mt-10 inline-flex items-center gap-4 rounded-full bg-[var(--bd-bg-2)] py-2 pl-2 pr-6">
            <span className="flex -space-x-3">
              {[
                ["M", "var(--bd-lilac)"],
                ["K", "var(--bd-sage)"],
                ["A", "var(--bd-mustard)"],
              ].map(([l, c]) => (
                <span key={l} className="grid size-11 place-items-center rounded-full text-[17px] font-bold text-[#191919] ring-4 ring-[var(--bd-bg-2)]" style={{ background: c }}>
                  {l}
                </span>
              ))}
            </span>
            <span className="text-[15px]">Three people, one table, too many stickers</span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Work ---------- */

const WORK = [
  { name: "Kaapi Kulture", what: "Identity, packaging", tag: "Brand", bg: "#2d6a4f", fg: "#f1e3c6", art: "cup" },
  { name: "Nila Clinic", what: "Website, signage", tag: "Web", bg: "#d8cfff", fg: "#191919", art: "wave" },
  { name: "Pattu & Co.", what: "Saree label launch", tag: "Motion", bg: "#ff8a6a", fg: "#191919", art: "stripes" },
  { name: "Chalk & Chai", what: "Café identity", tag: "Brand", bg: "#e8b54a", fg: "#191919", art: "dots" },
  { name: "Orbit Labs", what: "Product launch film", tag: "Motion", bg: "#222221", fg: "#f1f0e8", art: "orbit" },
  { name: "Gudi Toys", what: "Shop and packaging", tag: "Web", bg: "#a9d49e", fg: "#191919", art: "blocks" },
] as const;

function Art({ kind, fg }: { kind: (typeof WORK)[number]["art"]; fg: string }) {
  switch (kind) {
    case "cup":
      return <div className="absolute right-[8%] top-[12%] size-[44%]"><Cup /></div>;
    case "wave":
      return (
        <svg viewBox="0 0 200 100" className="absolute inset-x-0 bottom-[22%] w-full" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M0 ${50 + i * 14} Q50 ${20 + i * 14} 100 ${50 + i * 14} T200 ${50 + i * 14}`} fill="none" stroke={fg} strokeWidth="4" opacity={1 - i * 0.3} />
          ))}
        </svg>
      );
    case "stripes":
      return (
        <div className="absolute inset-y-0 right-0 flex w-1/2 gap-2 p-4" aria-hidden="true">
          {["#191919", "#e8b54a", "#d8cfff", "#191919"].map((c, i) => (
            <span key={i} className="flex-1 rounded-full" style={{ background: c, transform: `translateY(${(i % 2) * 18}%)` }} />
          ))}
        </div>
      );
    case "dots":
      return (
        <div className="absolute right-[8%] top-[10%] grid grid-cols-4 gap-2" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <span key={i} className="size-5 rounded-full" style={{ background: i % 5 === 0 ? "#ff8a6a" : "#191919", opacity: i % 5 === 0 ? 1 : 0.85 }} />
          ))}
        </div>
      );
    case "orbit":
      return (
        <div className="absolute right-[10%] top-[12%] size-[44%]" aria-hidden="true">
          <div className="bd-spin absolute inset-0 rounded-full border-2 border-dashed border-white/30">
            <span className="bd-ball absolute -top-3 left-1/2 size-7" style={v({ "--c": "#d8cfff" })} />
          </div>
          <span className="bd-ball absolute left-1/2 top-1/2 size-1/2 -translate-x-1/2 -translate-y-1/2" style={v({ "--c": "#ff8a6a" })} />
        </div>
      );
    case "blocks":
      return (
        <div className="absolute right-[8%] top-[12%] grid w-[42%] grid-cols-2 gap-2" aria-hidden="true">
          {["#191919", "#ff8a6a", "#d8cfff", "#e8b54a"].map((c, i) => (
            <span key={i} className="aspect-square rounded-[10px]" style={{ background: c, transform: `rotate(${i * 7 - 10}deg)` }} />
          ))}
        </div>
      );
  }
}

function Work() {
  return (
    <section id="work" aria-labelledby="bd-work-title" className="mx-auto max-w-[1300px] px-4 py-24 sm:py-32">
      <div className="flex flex-wrap items-end justify-between gap-6" data-reveal>
        <h2 id="bd-work-title" className="bd-huge text-[clamp(2.6rem,7vw,6.4rem)]">
          Recent work
        </h2>
        <p className="max-w-[34ch] text-[17px] text-[var(--bd-muted)]">A few things we made this year. All clients fictional, all colours real.</p>
      </div>
      <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {WORK.map((w, i) => (
          <li key={w.name} data-reveal style={v({ "--d": i % 3 })}>
            <a href="#hello" className="bd-tile block">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[18px]" style={{ background: w.bg, color: w.fg }}>
                <div className="bd-tile-art absolute inset-0">
                  <Art kind={w.art} fg={w.fg} />
                </div>
                <p className="absolute bottom-5 left-5 text-[clamp(1.6rem,2.6vw,2.2rem)] font-[800] uppercase leading-[0.9] tracking-[-0.03em]">
                  {w.name}
                </p>
                <span className="absolute left-5 top-5 rounded-full bg-[#191919]/85 px-3 py-1 text-[12.5px] font-medium text-[var(--bd-cream)]">
                  {w.tag}
                </span>
              </div>
              <p className="mt-3 px-1 text-[15px] text-[var(--bd-muted)]">{w.what}</p>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- Services and prices ---------- */

const SERVICES = [
  { name: "Brand identity", note: "Name, logo, colours, type and a guide your team will actually use.", sprint: "₹1.8L", monthly: "₹60k", bg: "var(--bd-lilac)" },
  { name: "Websites", note: "Fast, hand-built sites that look like your brand, not a theme.", sprint: "₹2.4L", monthly: "₹80k", bg: "var(--bd-sage)" },
  { name: "Motion", note: "Launch films, reels and animated posts in every size you need.", sprint: "₹90k", monthly: "₹45k", bg: "var(--bd-mustard)" },
  { name: "Packaging", note: "Boxes, labels and bags that people keep after the product's gone.", sprint: "₹1.2L", monthly: "₹50k", bg: "var(--bd-coral)" },
];

function Services() {
  const [mode, setMode] = useState<"sprint" | "monthly">("sprint");
  return (
    <section id="services" aria-labelledby="bd-services-title" className="mx-auto max-w-[1300px] px-4 py-24 sm:py-32">
      <div className="flex flex-wrap items-end justify-between gap-6" data-reveal>
        <h2 id="bd-services-title" className="bd-huge max-w-[12ch] text-[clamp(2.6rem,6.4vw,5.8rem)]">
          Four things, done properly.
        </h2>
        <div role="radiogroup" aria-label="Pricing" className="inline-flex rounded-full bg-[var(--bd-bg-2)] p-1.5">
          {(
            [
              ["sprint", "Per project"],
              ["monthly", "Monthly retainer"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={mode === id}
              onClick={() => setMode(id)}
              className={`bd-block rounded-full px-5 py-2.5 text-[15px] font-medium ${mode === id ? "bg-[var(--bd-cream)] text-[#191919]" : "text-[var(--bd-muted)]"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <ul className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SERVICES.map((s, i) => (
          <li key={s.name} data-reveal style={{ ...v({ "--d": i }), background: s.bg }} className="flex min-h-[340px] flex-col rounded-[20px] p-6 text-[#191919]">
            <h3 className="text-[1.9rem] font-[800] uppercase leading-[0.9] tracking-[-0.03em]">{s.name}</h3>
            <p className="mt-4 text-[16px] leading-snug opacity-80">{s.note}</p>
            <p className="mt-auto pt-10 text-[14px] font-medium opacity-70">{mode === "sprint" ? "From, per project" : "From, per month"}</p>
            <p key={mode} className="bd-rise text-[3rem] font-[800] leading-none tracking-[-0.04em]">
              {mode === "sprint" ? s.sprint : s.monthly}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- How we work ---------- */

const HOW = [
  ["Tell us", "Thirty minutes on a call: what you sell, who buys it, and what's not working."],
  ["We make", "Two weeks of sketches, then one direction, built properly. You see progress every Friday."],
  ["You launch", "Files, guides and a site you can edit, plus a month of tweaks on us."],
];

function How() {
  return (
    <section id="how" aria-labelledby="bd-how-title" className="relative mx-auto max-w-[1300px] px-4 py-24 sm:py-32">
      <h2 id="bd-how-title" className="bd-huge text-center text-[clamp(2.6rem,7vw,6.4rem)]" data-reveal>
        How it goes
      </h2>
      <ol className="mt-16 grid gap-4 md:grid-cols-3">
        {HOW.map(([title, text], i) => (
          <li key={title} data-reveal style={v({ "--d": i })} className="rounded-[22px] bg-[var(--bd-bg-2)] p-8">
            <span className="grid size-14 place-items-center rounded-full bg-[var(--bd-cream)] text-[22px] font-[800] text-[#191919]">{i + 1}</span>
            <h3 className="mt-10 text-[2.2rem] font-[800] uppercase leading-none tracking-[-0.03em]">{title}</h3>
            <p className="mt-4 text-[17px] leading-relaxed text-[var(--bd-muted)]">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ---------- Made for ---------- */

const FOR = ["Founders", "Cafés", "Bakeries", "Clinics", "D2C brands", "Architects", "Saree labels", "Bookshops", "Gyms", "Startups", "Restaurants", "Musicians", "Schools", "Toy makers", "You!"];
const CHIP_COLORS = ["var(--bd-lilac)", "var(--bd-sage)", "var(--bd-mustard)", "var(--bd-coral)", "var(--bd-cream)"];

function MadeFor() {
  return (
    <section aria-labelledby="bd-for-title" className="mx-auto max-w-[1100px] px-4 py-24 text-center sm:py-32">
      <h2 id="bd-for-title" className="text-[clamp(1.6rem,3vw,2.4rem)] font-semibold" data-reveal>
        We make things for
      </h2>
      <ul className="mt-10 flex flex-wrap justify-center gap-2.5" data-reveal style={v({ "--d": 1 })}>
        {FOR.map((who, i) => (
          <li
            key={who}
            className="bd-chip cursor-default rounded-full px-5 py-2.5 text-[clamp(1rem,1.6vw,1.3rem)] font-medium text-[#191919]"
            style={{ background: CHIP_COLORS[i % CHIP_COLORS.length] }}
          >
            {who}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- Hello and footer ---------- */

function Stickers() {
  return (
    <>
      <svg viewBox="0 0 100 100" aria-hidden="true" className="bd-float absolute left-[6%] top-[14%] w-[clamp(54px,8vw,110px)]" style={v({ "--r": "-12deg" })}>
        {[0, 60, 120, 180, 240, 300].map((d) => (
          <circle key={d} cx={r2(50 + Math.cos((d * Math.PI) / 180) * 24)} cy={r2(50 + Math.sin((d * Math.PI) / 180) * 24)} r="20" fill="#ff8a6a" />
        ))}
        <circle cx="50" cy="50" r="16" fill="#e8b54a" />
      </svg>
      <svg viewBox="0 0 100 100" aria-hidden="true" className="bd-float absolute right-[7%] top-[10%] w-[clamp(54px,8vw,110px)]" style={v({ "--r": "10deg", "--delay": "-2s" })}>
        <circle cx="50" cy="50" r="46" fill="#e8b54a" />
        <circle cx="35" cy="42" r="6" fill="#191919" />
        <circle cx="65" cy="42" r="6" fill="#191919" />
        <path d="M30 60q20 22 40 0" fill="none" stroke="#191919" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <svg viewBox="0 0 100 100" aria-hidden="true" className="bd-float absolute bottom-[12%] right-[16%] w-[clamp(44px,6vw,84px)]" style={v({ "--r": "20deg", "--delay": "-4s" })}>
        <path d="M40 6h20v34h34v20H60v34H40V60H6V40h34z" fill="#a9d49e" />
      </svg>
    </>
  );
}

function Hello() {
  return (
    <section id="hello" aria-labelledby="bd-hello-title" className="relative overflow-hidden px-4 py-32 text-center sm:py-44">
      <Stickers />
      <div className="relative" data-reveal>
        <h2 id="bd-hello-title" className="bd-huge text-[clamp(3rem,11vw,11rem)]">
          Say hello.
        </h2>
        <p className="mx-auto mt-6 max-w-[40ch] text-[18px] text-[var(--bd-muted)]">
          Tell us what you&apos;re making. We reply within a day, usually with a question and a doodle.
        </p>
        <div className="mt-10 inline-flex flex-wrap justify-center gap-[3px]">
          <a href="mailto:hello@bindu.example" className="bd-block flex h-[60px] items-center bg-[var(--bd-lilac)] px-8 text-[18px] font-medium text-[#191919]">
            hello@bindu.example
          </a>
          <a href="#top" className="bd-block flex h-[60px] items-center bg-[var(--bd-sage)] px-8 text-[18px] font-medium text-[#191919]">
            Back to top
          </a>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mx-2 mb-2 rounded-[24px] bg-[var(--bd-cream)] px-6 pb-8 pt-14 text-[#191919] sm:px-12">
      <div className="flex flex-wrap items-end justify-between gap-10">
        <p className="text-[clamp(4rem,14vw,13rem)] font-[900] italic leading-[0.8] tracking-[-0.07em]">
          b<span className="relative">ı<span className="absolute left-[80%] top-[0.08em] size-[0.2em] -translate-x-1/2 rounded-full bg-[var(--bd-coral)]" /></span>ndu
        </p>
        <div className="grid grid-cols-2 gap-x-14 gap-y-2 text-[16px]">
          {MENU.map(([label, href]) => (
            <a key={href} href={href} className="underline-offset-4 hover:underline">
              {label}
            </a>
          ))}
          <span>Instagram</span>
        </div>
      </div>
      <div className="mt-12 flex flex-col gap-3 border-t border-[#191919]/15 pt-6 text-[14px] opacity-70 sm:flex-row sm:justify-between">
        <p>© 2026 Bindu Studio, Indiranagar, Bengaluru. A fictional studio, made as an example of what OpenDes can build.</p>
        <Link href="/" className="font-medium underline-offset-4 hover:underline">
          Made with OpenDes
        </Link>
      </div>
    </footer>
  );
}

/* ---------- Page ---------- */

export function DesignAgencySite() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    el.classList.add("bd-js");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.1 },
    );
    el.querySelectorAll("[data-reveal]").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={root} className="bd">
      <a href="#bd-main" className="sr-only z-50 bg-[var(--bd-lilac)] px-4 py-2 text-[#191919] focus:not-sr-only focus:fixed focus:left-4 focus:top-20">
        Skip to content
      </a>
      <Nav />
      <main id="bd-main">
        <Hero />
        <Formats />
        <Studio />
        <Work />
        <Services />
        <How />
        <MadeFor />
        <Hello />
      </main>
      <Footer />
      <Link
        href="/"
        className="bd-block fixed bottom-3 right-3 z-30 flex items-center gap-2 rounded-full bg-[#191919]/85 px-3.5 py-2 text-[12px] text-[var(--bd-cream)] ring-1 ring-white/15 backdrop-blur-md"
      >
        <span className="size-2 rounded-full bg-[var(--bd-sage)]" aria-hidden="true" />
        <span className="hidden sm:inline">Example site ·</span> Made with OpenDes
      </Link>
    </div>
  );
}
