"use client";

import { useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { LayoutGrid } from "lucide-react";
import { ExampleCard } from "@/components/examples/example-card";
import { EXAMPLES } from "@/components/examples/data";

const TABS = [
  { id: "sites", label: "My sites" },
  { id: "examples", label: "Examples" },
] as const;

type Tab = (typeof TABS)[number]["id"];

export function HomePanel() {
  const [tab, setTab] = useState<Tab>("sites");

  return (
    <section
      aria-label="Your sites and examples"
      className="relative z-10 -mt-24 px-3 pb-3 sm:px-5 sm:pb-5"
    >
      <div className="mx-auto min-h-[420px] max-w-[1180px] rounded-[30px] border border-line bg-surface-1/90 p-3 shadow-[0_-40px_100px_-30px_rgba(0,0,0,0.7)] backdrop-blur-2xl sm:p-5">
        <div
          role="tablist"
          aria-label="Show"
          className="inline-flex rounded-full bg-bg/50 p-1 ring-1 ring-line"
        >
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`home-tab-${item.id}`}
                aria-selected={active}
                aria-controls="home-tabpanel"
                onClick={() => setTab(item.id)}
                className={`relative rounded-full px-4 py-2 text-[14.5px] font-medium transition-colors duration-300 ${
                  active ? "text-fg" : "text-fg-subtle hover:text-fg-muted"
                }`}
              >
                {active ? (
                  <m.span
                    layoutId="home-tab"
                    className="absolute inset-0 rounded-full bg-surface-3 ring-1 ring-white/10"
                    transition={{ type: "spring", stiffness: 420, damping: 36 }}
                  />
                ) : null}
                <span className="relative">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div id="home-tabpanel" role="tabpanel" aria-labelledby={`home-tab-${tab}`} className="mt-4">
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={tab}
              initial={{ opacity: 0, y: 10, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -6, filter: "blur(6px)" }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              {tab === "sites" ? (
                <div className="flex flex-col items-center px-6 py-20 text-center">
                  <span className="grid size-12 place-items-center rounded-[16px] bg-surface-2 text-fg-muted ring-1 ring-line-strong">
                    <LayoutGrid className="size-5" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <p className="mt-5 text-[1.1rem] font-semibold">No sites yet</p>
                  <p className="mt-1.5 max-w-[34ch] text-[15px] text-fg-muted">
                    Describe your business above and your first site shows up here.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {EXAMPLES.map((example, index) => (
                    <ExampleCard key={example.id} index={index} />
                  ))}
                </div>
              )}
            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
