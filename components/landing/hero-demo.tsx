"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { CaSite, ClassesSite, SweetsSite } from "./mock-sites";

const EXAMPLES = [
  {
    id: "sweets",
    label: "Sweet shop, Indore",
    prompt:
      "Sharma Sweets, Indore. Mithai and namkeen. Orders on WhatsApp. Hindi and English.",
    description:
      "Example website for a sweet shop in Indore, in Hindi and English, with WhatsApp ordering",
    Site: SweetsSite,
  },
  {
    id: "ca",
    label: "CA firm, Pune",
    prompt:
      "Mehta & Rao, chartered accountants in Pune. GST and tax filing for small businesses. Clients book a call.",
    description:
      "Example website for a chartered accountancy firm in Pune with a call booking button",
    Site: CaSite,
  },
  {
    id: "classes",
    label: "Physics classes, Lucknow",
    prompt:
      "Aarav Physics Classes, Lucknow. Class 11 and 12, small batches. Parents book a free demo.",
    description:
      "Example website for physics coaching classes in Lucknow with fees and a demo class button",
    Site: ClassesSite,
  },
] as const;

export function HeroDemo() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = EXAMPLES[active];

  function onKeyDown(event: KeyboardEvent, index: number) {
    let next: number;
    if (event.key === "ArrowRight") next = (index + 1) % EXAMPLES.length;
    else if (event.key === "ArrowLeft")
      next = (index - 1 + EXAMPLES.length) % EXAMPLES.length;
    else return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className="mx-auto flex max-w-[340px] flex-col items-center gap-6 lg:max-w-[360px]">
      <div
        id="demo-panel"
        role="tabpanel"
        aria-labelledby={`demo-tab-${current.id}`}
        className="flex w-full flex-col items-center gap-5"
      >
        <p className="w-full rounded-[14px] bg-white px-4 py-3.5 text-[15px] leading-snug text-ink">
          {current.prompt}
        </p>

        <div
          role="img"
          aria-label={current.description}
          className="relative h-[584px] w-[304px] shrink-0 rounded-[44px] bg-ink p-[10px]"
        >
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-[18px] z-10 h-[14px] w-[70px] -translate-x-1/2 rounded-full bg-ink"
          />
          <div
            aria-hidden="true"
            className="relative h-full w-full overflow-hidden rounded-[34px] bg-white"
          >
            {/* Re-keyed so the build-up animation replays for each example */}
            <div
              key={current.id}
              style={{
                width: 360,
                height: 720,
                transform: "scale(0.78)",
                transformOrigin: "top left",
              }}
            >
              <current.Site />
            </div>
          </div>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Example businesses"
        className="flex flex-wrap justify-center gap-2"
      >
        {EXAMPLES.map((example, index) => (
          <button
            key={example.id}
            ref={(node) => {
              tabs.current[index] = node;
            }}
            id={`demo-tab-${example.id}`}
            role="tab"
            type="button"
            aria-selected={index === active}
            aria-controls="demo-panel"
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={`rounded-full border-2 px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              index === active
                ? "border-haldi bg-haldi text-ink"
                : "border-white/70 text-white hover:border-white hover:bg-white/10"
            }`}
          >
            {example.label}
          </button>
        ))}
      </div>

      <p className="text-center text-sm text-white/85">
        Examples for imaginary businesses. Your site uses your name, your
        photos and your words.
      </p>
    </div>
  );
}
