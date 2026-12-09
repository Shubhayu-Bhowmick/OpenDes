import { WaitlistForm } from "./waitlist-form";
import { Wordmark } from "./site-header";

const wrap = "mx-auto max-w-6xl px-6";

function SectionHeading({
  id,
  children,
  note,
}: {
  id: string;
  children: React.ReactNode;
  note?: string;
}) {
  return (
    <div className="lg:col-span-4">
      <h2 id={id} className="font-display text-[clamp(2.6rem,5vw,4rem)]">
        {children}
      </h2>
      {note ? (
        <p className="mt-5 max-w-[30ch] text-muted-foreground">{note}</p>
      ) : null}
    </div>
  );
}

const FEATURES = [
  [
    "Loads fast on slow data",
    "Pages stay small, and every photo is shrunk before it goes live.",
  ],
  [
    "Calls and WhatsApp in one tap",
    "Every site puts call and WhatsApp buttons where visitors look first.",
  ],
  [
    "Hindi, English, or both",
    "Write in either language, or use both on the same page.",
  ],
  [
    "Change it by chatting",
    "Say “make the prices bigger” or “add Sunday hours” and watch it update.",
  ],
  [
    "Your own address",
    "Start on a free OpenDes address. Connect your .in or .com domain when you're ready.",
  ],
] as const;

export function Features() {
  return (
    <section aria-labelledby="features-title" className="border-t border-border">
      <div className={`${wrap} grid gap-10 py-20 lg:grid-cols-12 lg:gap-12 lg:py-28`}>
        <SectionHeading id="features-title">
          Built for the phones your customers use.
        </SectionHeading>
        <dl className="lg:col-span-8">
          {FEATURES.map(([term, text]) => (
            <div
              key={term}
              className="grid gap-1 border-t border-ink/15 py-5 sm:grid-cols-[15rem_1fr] sm:gap-8 last:border-b"
            >
              <dt className="text-[1.3rem] font-semibold leading-tight">
                {term}
              </dt>
              <dd className="max-w-[52ch] text-[1.05rem] text-ink/80">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

const STEPS = [
  [
    "Describe your business",
    "Your business name, what you sell, your city and a phone number. Add photos and a logo if you have them.",
  ],
  [
    "Look at the preview",
    "Ask for changes in plain words until it feels right. Each change shows up straight away.",
  ],
  [
    "Publish",
    "One tap and your site is live, on a free OpenDes address or on your own domain.",
  ],
] as const;

export function HowItWorks() {
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className="border-t border-border"
    >
      <div className={`${wrap} grid gap-10 py-20 lg:grid-cols-12 lg:gap-12 lg:py-28`}>
        <SectionHeading id="how-title">
          From message to live site in three steps.
        </SectionHeading>
        <ol className="lg:col-span-8">
          {STEPS.map(([title, text], index) => (
            <li
              key={title}
              className="grid grid-cols-[4.5rem_1fr] items-start gap-4 border-t border-ink/15 py-6 sm:grid-cols-[6.5rem_1fr] last:border-b"
            >
              <span
                aria-hidden="true"
                className="font-display text-[4.5rem] leading-[0.85] text-neel sm:text-[6rem]"
              >
                {index + 1}
              </span>
              <div>
                <h3 className="text-[1.5rem] font-semibold leading-tight">
                  {title}
                </h3>
                <p className="mt-2 max-w-[48ch] text-[1.05rem] text-ink/80">
                  {text}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const RATES = [
  ["Your website, built and published", "one time", "₹499"],
  ["Free OpenDes address, hosting included", "for as long as you keep the site", "₹0"],
  ["Your own domain, .in or .com", "per year", "₹999"],
  ["20 more changes by chat", "when you use up the first batch", "₹99"],
] as const;

export function RateList() {
  return (
    <section
      id="rates"
      aria-labelledby="rates-title"
      className="border-t border-border"
    >
      <div className={`${wrap} grid gap-10 py-20 lg:grid-cols-12 lg:gap-12 lg:py-28`}>
        <SectionHeading
          id="rates-title"
          note="Prices are listed up front, in rupees, with nothing hidden."
        >
          Rates.
        </SectionHeading>
        <div className="lg:col-span-8">
          <div className="rounded-[22px] border-2 border-ink bg-white p-6 sm:p-9">
            <ul className="flex flex-col gap-6">
              {RATES.map(([item, note, price]) => (
                <li key={item} className="flex items-end gap-3">
                  <div className="min-w-0">
                    <p className="text-[1.15rem] font-semibold leading-snug">
                      {item}
                    </p>
                    <p className="text-sm text-muted-foreground">{note}</p>
                  </div>
                  <span
                    aria-hidden="true"
                    className="mb-2 min-w-6 flex-1 border-b-2 border-dotted border-ink/40"
                  />
                  <span className="font-display text-[2.6rem] leading-none">
                    {price}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            Launch prices. They may change before OpenDes opens.
          </p>
        </div>
      </div>
    </section>
  );
}

const QUESTIONS = [
  [
    "Can I use OpenDes today?",
    "Not yet. Join the waitlist and we'll send one email when it opens.",
  ],
  [
    "What do I need to start?",
    "Your business name, what you sell, your city, and a phone number for calls and WhatsApp. Photos and a logo help, and you can add them later.",
  ],
  [
    "Do I need to know anything about websites?",
    "No. If you can describe your business in a message, you can use OpenDes.",
  ],
  [
    "Which languages does it support?",
    "Hindi and English to begin with, on the same page if you like. More Indian languages come after that.",
  ],
  [
    "Why is it so much cheaper than hiring a designer?",
    "OpenDes builds from a tested set of layouts and styles instead of designing every site from scratch. That keeps the price low and the result consistent.",
  ],
] as const;

export function Faq() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="border-t border-border"
    >
      <div className={`${wrap} grid gap-10 py-20 lg:grid-cols-12 lg:gap-12 lg:py-28`}>
        <SectionHeading id="faq-title">Questions.</SectionHeading>
        <div className="lg:col-span-8">
          {QUESTIONS.map(([question, answer]) => (
            <details
              key={question}
              className="group border-t border-ink/15 py-5 last:border-b"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[1.2rem] font-semibold leading-snug [&::-webkit-details-marker]:hidden">
                {question}
                <span
                  aria-hidden="true"
                  className="font-display text-[2rem] leading-none text-neel transition-transform group-open:rotate-45 motion-reduce:transition-none"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 max-w-[56ch] text-ink/80">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="bg-ink text-chuna">
      <div className={`${wrap} py-20 lg:py-28`}>
        <h2
          id="cta-title"
          className="font-display max-w-[14ch] text-[clamp(3rem,7vw,5.5rem)]"
        >
          Get one email when OpenDes opens.
        </h2>
        <div className="mt-10">
          <WaitlistForm id="cta" onDark />
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className={`${wrap} flex items-center justify-between gap-4 py-8`}>
        <Wordmark />
        <p className="text-sm text-muted-foreground">© 2026 OpenDes</p>
      </div>
    </footer>
  );
}
