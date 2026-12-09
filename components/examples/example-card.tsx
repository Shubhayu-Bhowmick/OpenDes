"use client";

import { useRef } from "react";
import { m, useInView } from "motion/react";
import { sendPrompt } from "@/components/composer/prompt-bus";
import { CANVAS_H, CANVAS_W } from "./mock-sites";
import { EXAMPLES } from "./data";

const SCREEN_W = 206;

/** Takes an index, not the example: the example holds a component, which a server component cannot pass down. */
export function ExampleCard({ index }: { index: number }) {
  const example = EXAMPLES[index];
  const ref = useRef<HTMLElement>(null);
  // Mount the site only once it's visible, so its build-up plays in view.
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const { Site } = example;

  return (
    <m.article
      ref={ref}
      initial={{ opacity: 0, y: 28, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: index * 0.08 }}
      className="group rounded-[26px] border border-line bg-surface-2 p-2 transition-colors duration-500 hover:border-line-strong"
    >
      <div
        className="relative h-[300px] overflow-hidden rounded-[20px]"
        style={{
          background: `radial-gradient(90% 75% at 50% 105%, ${example.tint}66 0%, transparent 70%), #0d0e14`,
        }}
      >
        <div className="grain" />
        <div
          role="img"
          aria-label={`Example website for ${example.name}, a ${example.kind.toLowerCase()} in ${example.city}`}
          className="absolute left-1/2 top-9 h-[440px] w-[220px] -translate-x-1/2 rounded-[36px] bg-[#05060a] p-[7px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/10 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2.5"
        >
          <div aria-hidden="true" className="relative h-full w-full overflow-hidden rounded-[29px] bg-white">
            <div
              className="absolute left-0 top-0 origin-top-left"
              style={{
                width: CANVAS_W,
                height: CANVAS_H,
                transform: `scale(${SCREEN_W / CANVAS_W})`,
              }}
            >
              {inView ? <Site /> : null}
            </div>
            <div className="absolute left-1/2 top-[6px] z-10 h-[15px] w-[56px] -translate-x-1/2 rounded-full bg-[#05060a]" />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-4">
        <div className="min-w-0">
          <h3 className="truncate text-[17px] font-semibold tracking-[-0.01em]">{example.name}</h3>
          <p className="text-[14px] text-fg-muted">
            {example.kind}, {example.city}
          </p>
        </div>
        <m.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => sendPrompt({ text: example.prompt, scroll: true })}
          className="shrink-0 rounded-full border border-line-strong px-3.5 py-1.5 text-[14px] font-medium text-fg transition-colors duration-300 hover:bg-surface-3"
        >
          Use this prompt
        </m.button>
      </div>
    </m.article>
  );
}
