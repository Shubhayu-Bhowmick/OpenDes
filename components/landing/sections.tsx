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
import { LiveCard } from "@/components/examples/live-card";
import { SHOWCASE } from "@/components/examples/showcase";
import { Suspense } from "react";
import { CHECKED_ON, COMPETITORS } from "@/lib/billing/compare";
import { CREDIT_COST, INR_PER, PRICE_BOOK, WELCOME_CREDITS, formatPrice, fromUsd, packName, type Currency } from "@/lib/billing/plans";
import { visitorCurrency } from "@/lib/geo";
import { DISCORD_URL } from "@/lib/community";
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
            Imaginary businesses, real websites. Open any of them.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SHOWCASE.map((site, index) => (
            <LiveCard key={site.id} site={site} index={index} />
          ))}
          {/* Placeholder mock-ups fill the rest until each finished site replaces one. */}
          {EXAMPLES.slice(SHOWCASE.length).map((example, i) => (
            <ExampleCard key={example.id} index={SHOWCASE.length + i} />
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

/* ---------- The price question: why so expensive? ---------- */

const ROWS: { label: string; key: "plan" | "first" | "domain" | "credits" | "design" }[] = [
  { label: "Monthly plan", key: "plan" },
  { label: "Your first site", key: "first" },
  { label: "Your own domain", key: "domain" },
  { label: "Credits", key: "credits" },
  { label: "Made for", key: "design" },
];

function money(usd: number, currency: Currency) {
  return currency === "USD" ? `$${usd}` : fromUsd(usd, currency);
}

async function PriceStory() {
  const currency = await visitorCurrency();
  const [small] = PRICE_BOOK[currency];
  const lovable = COMPETITORS[0];
  const columns = [
    ...COMPETITORS.map((c) => ({
      name: c.name,
      ours: false,
      values: {
        plan: `${money(c.monthlyUsd, currency)} a month${currency === "USD" ? "" : ` (US$${c.monthlyUsd})`}. ${c.monthlyNote}.`,
        first: c.firstSite,
        domain: c.ownDomain,
        credits: c.credits,
        design: c.madeFor,
      },
      year: money(c.yearUsd, currency),
      yearNote: c.yearNote,
    })),
    {
      name: "OpenDes",
      ours: true,
      values: {
        plan: "None. Pay only when you want more changes.",
        first: `Free: ${WELCOME_CREDITS} credits, a full site and about 20 changes`,
        domain: "Free on an OpenDes address. Your own domain free too, coming soon",
        credits: `Never expire. ${formatPrice(small.price, currency)} for 100 more`,
        design: "Small-business websites, designed for your business by an AI art director",
      },
      year: formatPrice(0, currency),
      yearNote: "On an OpenDes address, with your first site and changes included",
    },
  ];

  return (
    <div className="grid gap-14 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <h2 id="price-title" className="font-display text-[clamp(2.2rem,4.6vw,3.6rem)] leading-[1.02]">
          Why does a website cost {money(lovable.yearUsd, currency)} a year?
        </h2>
        <p className="mt-6 text-[1.1rem] leading-relaxed text-fg-muted">
          AI can design a site in minutes. Then the subscription starts: a monthly plan to use your own address,
          credits that run out, a badge on the free tier. For a sweet shop or a clinic, that&apos;s a lot to pay every
          year for one page.
        </p>
        <p className="mt-5 text-[1.1rem] leading-relaxed text-fg">
          OpenDes charges for none of it. Your first site and publishing are free, and when you want more changes,{" "}
          {formatPrice(small.price, currency)} buys 100 credits that never expire.
        </p>
      </div>

      <div className="lg:col-span-8">
        <div className="grid gap-3 md:grid-cols-3 md:grid-rows-[repeat(7,auto)] md:gap-y-0">
          {columns.map((col) => (
            <article
              key={col.name}
              aria-labelledby={`price-${col.name}`}
              className={`relative flex flex-col overflow-hidden rounded-[26px] p-6 md:row-span-7 md:grid md:grid-rows-subgrid md:gap-y-4 ${
                col.ours
                  ? "border border-white/15 bg-surface-2 shadow-[0_30px_80px_-30px_rgba(255,122,47,0.35)]"
                  : "border border-line bg-surface-1"
              }`}
            >
              {col.ours ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-[radial-gradient(circle,rgba(255,122,47,0.35),rgba(245,183,0,0.12)_45%,transparent_70%)] blur-xl"
                />
              ) : null}
              <h3 id={`price-${col.name}`} className={`relative text-[1.25rem] font-semibold tracking-[-0.02em] ${col.ours ? "text-fg" : "text-fg-muted"}`}>
                {col.name}
              </h3>
              <dl className="relative mt-5 flex-1 space-y-4 md:contents">
                {ROWS.map((row) => (
                  <div key={row.key}>
                    <dt className="text-[12.5px] font-medium text-fg-subtle">{row.label}</dt>
                    <dd className={`mt-0.5 text-[14.5px] leading-snug ${col.ours ? "text-fg" : "text-fg-muted"}`}>
                      {col.values[row.key]}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="relative mt-6 self-start border-t border-line pt-5 md:mt-2">
                <p className="text-[12.5px] font-medium text-fg-subtle">Year one</p>
                <p
                  className={`mt-1 text-[2.4rem] font-semibold leading-none tracking-[-0.04em] tabular-nums ${
                    col.ours ? "text-fg" : "text-fg-muted"
                  }`}
                >
                  {col.year}
                </p>
                <p className="mt-2 text-[13px] leading-snug text-fg-subtle">{col.yearNote}</p>
              </div>
            </article>
          ))}
        </div>
        <p className="mt-4 px-2 text-[13px] leading-relaxed text-fg-subtle">
          Lovable and v0 prices from {COMPETITORS.map((c) => c.source).join(" and ")} on {CHECKED_ON}, monthly billing, in
          US dollars
          {currency === "USD" ? "" : `, shown in your currency at about ${formatPrice(INR_PER.USD * 100, "INR")} to the dollar`}
          . Both also build full web apps, which OpenDes doesn&apos;t: it makes websites for businesses.
        </p>
      </div>
    </div>
  );
}

function PriceStoryFallback() {
  return (
    <div className="grid gap-14 lg:grid-cols-12" aria-busy="true">
      <div className="space-y-4 lg:col-span-4">
        <div className="h-12 w-4/5 rounded bg-white/[0.06]" />
        <div className="h-12 w-3/5 rounded bg-white/[0.06]" />
        <div className="h-24 w-full rounded bg-white/[0.04]" />
      </div>
      <div className="grid gap-3 md:grid-cols-3 lg:col-span-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-[30rem] rounded-[26px] border border-line bg-surface-1" />
        ))}
      </div>
    </div>
  );
}

export function PriceQuestion() {
  return (
    <section id="price" aria-labelledby="price-title" className="border-t border-line py-28 sm:py-36">
      <div className={wrap}>
        <Suspense fallback={<PriceStoryFallback />}>
          <PriceStory />
        </Suspense>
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

const CURRENCY_NAME: Record<Currency, string> = {
  INR: "Indian rupees",
  USD: "US dollars",
  EUR: "euros",
  GBP: "British pounds",
  CAD: "Canadian dollars",
  AUD: "Australian dollars",
  SGD: "Singapore dollars",
  AED: "UAE dirhams",
};

/** Prices in the visitor's currency (see currencyForCountry). */
async function LocalRates() {
  const currency = await visitorCurrency();
  return (
    <>
      <div className="rounded-[28px] border border-line bg-surface-1 p-2">
        <RateRows rows={ratesFor(currency)} />
      </div>
      <p className="mt-4 px-2 text-[14px] text-fg-subtle">
        Prices in {CURRENCY_NAME[currency]}.{" "}
        {currency === "INR"
          ? ""
          : `Payments go through PayU India, so your card is charged about ${formatPrice(PRICE_BOOK[currency][0].chargePaise, "INR")} for 100 credits and shows it in your currency. `}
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
            title="What you pay. All of it."
            lead="No subscription, no hosting bill, no badge to remove. Building and publishing are free; you only pay for more changes by chat."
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
  ["Why is it so cheap?", "The only thing that really costs us money is the AI work, so that's the only thing we charge for. A website is one small page, and hosting it costs us almost nothing, so publishing and hosting are free."],
  ["How is OpenDes different from Lovable or v0?", "They're great tools for building apps, and they charge a monthly plan. OpenDes only makes websites for businesses, has no monthly plan, and plans a design direction for each business before it writes any code, so two dentists in the same city don't get the same site."],
] as const;

const BETA_QUESTION = [
  "What is the free beta?",
  "A free preview of how OpenDes designs. It runs on Gemini Flash instead of the model paid sites use, so pages are simpler, but you get the same design process: three art directions, one picked, a page written from scratch. Sign in with Google and you get a few new designs and plenty of changes each day. Tell us what you think on our Discord.",
] as const;

export function Questions({ beta = false }: { beta?: boolean }) {
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-line py-28 sm:py-36">
      <div className={`${wrap} grid gap-14 lg:grid-cols-12`}>
        <div className="lg:col-span-5">
          <Heading id="faq-title" title="Questions." />
        </div>
        <div className="lg:col-span-7">
          <Faq items={beta ? [BETA_QUESTION, ...QUESTIONS] : QUESTIONS} />
        </div>
      </div>
    </section>
  );
}

/* ---------- Community (Discord) ---------- */

const BETA_ASKS = [
  ["Show what you built", "Post your site. We look at every one, and the best ones shape what OpenDes learns next."],
  ["Tell us what broke", "A page that came out wrong, a change that didn't land. Screenshots help us fix it fast."],
  ["Ask for what's missing", "A language, a section, a kind of business we don't handle well yet. The beta is when to ask."],
] as const;

const WAITLIST_ASKS = [
  ["See it being built", "New designs, early sites and what we're working on, before anyone else."],
  ["Tell us what you need", "Your business, your language, the pages you'd want. It shapes what we build first."],
  ["Be first in", "When the builder opens, the people on the Discord hear about it first."],
] as const;

export function Community({ beta = false }: { beta?: boolean }) {
  const asks = beta ? BETA_ASKS : WAITLIST_ASKS;
  return (
    <section id="community" aria-labelledby="community-title" className="border-t border-line py-28 sm:py-36">
      <div className={`${wrap} grid gap-12 lg:grid-cols-12 lg:gap-14`}>
        <div className="lg:col-span-5">
          <Heading
            id="community-title"
            title="Help shape OpenDes."
            lead={
              beta
                ? "The beta is where we find out what OpenDes gets wrong. Our Discord is where you tell us, and where new things show up first."
                : "OpenDes is being built in the open. Join the Discord to follow along and tell us what your business needs from a website."
            }
          />
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-9 inline-flex items-center gap-2.5 rounded-full bg-[#5865F2] px-6 py-3 text-[1rem] font-semibold text-white transition-[background-color,transform] duration-200 hover:bg-[#4752e0] active:scale-[0.97]"
          >
            <MessagesSquare className="size-[18px]" aria-hidden="true" />
            Join the Discord
          </a>
        </div>
        <ul className="divide-y divide-line border-y border-line lg:col-span-6 lg:col-start-7">
          {asks.map(([title, body]) => (
            <li key={title} className="grid gap-1.5 py-6 sm:grid-cols-[13rem_1fr] sm:gap-6">
              <p className="text-[1.0625rem] font-medium text-fg">{title}</p>
              <p className="text-[15.5px] leading-relaxed text-fg-muted">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Closing call to action ---------- */

export function FinalCta({ beta = false }: { beta?: boolean }) {
  return (
    <section aria-labelledby="cta-title" className="px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="relative isolate mx-auto max-w-[1280px] overflow-hidden rounded-[34px] border border-line px-6 pb-36 pt-28 text-center">
        <Subah />
        <div className="relative z-10 mx-auto flex max-w-[34rem] flex-col items-center">
          <h2 id="cta-title" className="font-display text-[clamp(2.2rem,5vw,3.8rem)]">
            Your website is one message away.
          </h2>
          <p className="mt-4 text-[1.1rem] text-fg-muted">
            {beta
              ? "Tell us about your business and watch the free beta design it, right now."
              : "Tell us about your business. We'll build it first when OpenDes opens."}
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
      <div className="flex items-center gap-5 text-[14px] text-fg-subtle">
        <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-fg">
          Discord
        </a>
        <p>© 2026 OpenDes. Made in India.</p>
      </div>
    </footer>
  );
}
