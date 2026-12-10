import {
  Gauge,
  Globe,
  Languages,
  MessagesSquare,
  PhoneCall,
  type LucideIcon,
} from "lucide-react";
import { Subah } from "@/components/ambient/subah";
import { Wordmark } from "@/components/brand/logo";
import { ExampleCard } from "@/components/examples/example-card";
import { EXAMPLES } from "@/components/examples/data";
import { Suspense } from "react";
import { CREDIT_COST, PRICE_BOOK, WELCOME_CREDITS, formatPrice, packName, type Currency } from "@/lib/billing/plans";
import { visitorCurrency } from "@/lib/geo";
import { Faq } from "./faq";
import { StartButton } from "./start-button";

const wrap = "mx-auto w-full max-w-[1240px] px-5 sm:px-6";

function Heading({ id, title, lead }: { id: string; title: string; lead?: string }) {
  return (
    <div className="max-w-[40rem]">
      <h2 id={id} className="font-display text-[clamp(2rem,4.2vw,3.2rem)]">
        {title}
      </h2>
      {lead ? <p className="mt-4 text-[1.1rem] text-fg-muted">{lead}</p> : null}
    </div>
  );
}

/* ---------- Example panel: rises over the hero glow ---------- */

export function ExamplesPanel() {
  return (
    <section
      id="examples"
      aria-labelledby="examples-title"
      className="relative z-10 -mt-32 px-3 sm:px-5"
    >
      <div className="mx-auto max-w-[1280px] rounded-[34px] border border-line bg-surface-1/90 p-3 shadow-[0_-40px_100px_-30px_rgba(0,0,0,0.7)] backdrop-blur-2xl sm:p-5">
        <div className="flex flex-col gap-2 px-2 pb-5 pt-3 sm:flex-row sm:items-end sm:justify-between sm:px-3">
          <h2 id="examples-title" className="text-[1.375rem] font-semibold tracking-[-0.02em]">
            Example sites
          </h2>
          <p className="text-[14px] text-fg-subtle">
            Imaginary businesses. Yours uses your name, photos and words.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {EXAMPLES.map((example, index) => (
            <ExampleCard key={example.id} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- How it works ---------- */

const STEPS = [
  [
    "Describe your business",
    "Your name, what you sell, your city and a phone number. Add photos and a logo if you have them.",
  ],
  [
    "Look at the preview",
    "Ask for changes in plain words until it feels right. Each change shows up in a few seconds.",
  ],
  [
    "Publish",
    "One tap and your site is live, on a free OpenDes address or on your own domain.",
  ],
] as const;

export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="py-28 sm:py-36">
      <div className={wrap}>
        <Heading
          id="how-title"
          title="From one message to a live site."
          lead="No templates to pick and no editor to learn. You talk, OpenDes builds."
        />
        <ol className="mt-14 grid gap-3 md:grid-cols-3">
          {STEPS.map(([title, text], index) => (
            <li
              key={title}
              className="rounded-[24px] border border-line bg-surface-1 p-6 sm:p-7"
            >
              <span className="grid size-9 place-items-center rounded-full bg-surface-3 text-[15px] font-semibold ring-1 ring-line-strong">
                {index + 1}
              </span>
              <h3 className="mt-8 text-[1.3rem] font-semibold tracking-[-0.02em]">{title}</h3>
              <p className="mt-2 text-fg-muted">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- Features ---------- */

const FEATURES: [LucideIcon, string, string][] = [
  [Gauge, "Loads fast on slow data", "Pages stay small, and every photo is shrunk before it goes live."],
  [PhoneCall, "Calls and WhatsApp in one tap", "Every site keeps call and WhatsApp buttons within thumb's reach."],
  [Languages, "Hindi, English, or both", "Write in either language, or use both on the same page."],
  [MessagesSquare, "Change it by chatting", "Say “make the prices bigger” or “add Sunday hours” and watch it update."],
  [Globe, "Your own address", "Start on a free OpenDes address. Connect your .in or .com when you're ready."],
];

export function Features() {
  return (
    <section aria-labelledby="features-title" className="border-t border-line py-28 sm:py-36">
      <div className={`${wrap} grid gap-14 lg:grid-cols-12`}>
        <div className="lg:col-span-5">
          <Heading
            id="features-title"
            title="Built for the phones your customers use."
            lead="Most of your visitors arrive on a phone, often on patchy data. Every OpenDes site is made for that first."
          />
        </div>
        <ul className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:col-span-7">
          {FEATURES.map(([Icon, title, text]) => (
            <li key={title}>
              <span className="grid size-11 place-items-center rounded-[14px] bg-surface-2 text-fg ring-1 ring-line-strong">
                <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-[1.125rem] font-semibold tracking-[-0.01em]">{title}</h3>
              <p className="mt-1.5 text-fg-muted">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Rates ---------- */

function ratesFor(currency: Currency): [string, string, string][] {
  const [small, large] = PRICE_BOOK[currency];
  return [
    ["Build your site", `${WELCOME_CREDITS} credits to start, enough for your first site and about 20 changes`, "Free"],
    ["Publish on an OpenDes address", "hosting included, for as long as you keep the site", "Free"],
    [packName(small), `a change uses ${CREDIT_COST.edit} credit, a new site ${CREDIT_COST.build}`, formatPrice(small.price, currency)],
    [packName(large), "for bigger rewrites or several sites, credits never expire", formatPrice(large.price, currency)],
    ["Use your own domain", "connect a domain you already own, coming soon", "Free"],
  ];
}

function RateRows({ rows }: { rows: [string, string, string][] }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map(([item, note, price]) => (
        <li key={item} className="flex items-end gap-4 px-5 py-5 sm:px-6">
          <div className="min-w-0">
            <p className="text-[1.08rem] font-medium leading-snug">{item}</p>
            <p className="mt-0.5 text-[14px] text-fg-subtle">{note}</p>
          </div>
          <span aria-hidden="true" className="mb-2 hidden min-w-6 flex-1 border-b border-dotted border-white/20 sm:block" />
          <span className="ml-auto whitespace-nowrap text-[1.9rem] font-semibold leading-none tracking-[-0.03em]">
            {price}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Prices in the visitor's currency: rupees in India, US dollars elsewhere. */
async function LocalRates() {
  const currency = await visitorCurrency();
  return (
    <>
      <div className="rounded-[28px] border border-line bg-surface-1 p-2">
        <RateRows rows={ratesFor(currency)} />
      </div>
      <p className="mt-4 px-2 text-[14px] text-fg-subtle">
        {currency === "INR" ? "Prices in Indian rupees. " : "Prices in US dollars. "}
        Launch prices, they may change before OpenDes opens.
      </p>
    </>
  );
}

function RatesFallback() {
  return (
    <div className="rounded-[28px] border border-line bg-surface-1 p-2" aria-busy="true">
      <ul className="divide-y divide-line">
        {[0, 1, 2, 3, 4].map((i) => (
          <li key={i} className="flex items-end justify-between gap-4 px-5 py-5 sm:px-6">
            <div className="space-y-2">
              <div className="h-4 w-40 rounded bg-white/[0.06]" />
              <div className="h-3 w-64 max-w-full rounded bg-white/[0.04]" />
            </div>
            <div className="h-7 w-16 rounded bg-white/[0.06]" />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Rates() {
  return (
    <section id="rates" aria-labelledby="rates-title" className="border-t border-line py-28 sm:py-36">
      <div className={`${wrap} grid gap-14 lg:grid-cols-12`}>
        <div className="lg:col-span-5">
          <Heading
            id="rates-title"
            title="Simple rates."
            lead="Building, publishing and hosting are free, on our address or your own domain. You only pay for more changes by chat."
          />
        </div>
        <div className="lg:col-span-7">
          <Suspense fallback={<RatesFallback />}>
            <LocalRates />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

/* ---------- Questions ---------- */

const QUESTIONS = [
  ["Can I use OpenDes today?", "Not yet. Write your message above and leave your email. We'll build your site first when it opens."],
  ["What do I need to start?", "Your business name, what you sell, your city, and a phone number for calls and WhatsApp. Photos and a logo help, and you can add them later."],
  ["Do I need to know anything about websites?", "No. If you can describe your business in a message, you can use OpenDes."],
  ["Which languages does it support?", "Hindi and English to begin with, on the same page if you like. More Indian languages come after that."],
  ["Why is it so much cheaper than hiring a designer?", "OpenDes builds from a tested set of layouts and styles instead of designing every site from scratch. That keeps the price low and the result consistent."],
] as const;

export function Questions() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-line py-28 sm:py-36">
      <div className={`${wrap} grid gap-14 lg:grid-cols-12`}>
        <div className="lg:col-span-5">
          <Heading id="faq-title" title="Questions." />
        </div>
        <div className="lg:col-span-7">
          <Faq items={QUESTIONS} />
        </div>
      </div>
    </section>
  );
}

/* ---------- Closing call to action ---------- */

export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="relative isolate mx-auto max-w-[1280px] overflow-hidden rounded-[34px] border border-line px-6 pb-36 pt-28 text-center">
        <Subah />
        <div className="relative z-10 mx-auto flex max-w-[34rem] flex-col items-center">
          <h2 id="cta-title" className="font-display text-[clamp(2.2rem,5vw,3.8rem)]">
            Your website is one message away.
          </h2>
          <p className="mt-4 text-[1.1rem] text-fg-muted">
            Tell us about your business. We&apos;ll build it first when OpenDes opens.
          </p>
          <div className="mt-9">
            <StartButton>Write your message</StartButton>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className={`${wrap} flex flex-col items-start justify-between gap-4 py-10 sm:flex-row sm:items-center`}>
      <Wordmark />
      <p className="text-[14px] text-fg-subtle">© 2026 OpenDes. Made in India.</p>
    </footer>
  );
}
