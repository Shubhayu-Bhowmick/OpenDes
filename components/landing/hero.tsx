import type { CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { Subah } from "@/components/ambient/subah";
import { Composer } from "@/components/composer/composer";
import { PromptChips } from "@/components/examples/prompt-chips";
import { PUBLISH, rupees } from "@/lib/billing/plans";

const d = (n: number) => ({ "--d": n }) as CSSProperties;

export function Hero() {
  return (
    <section
      id="top"
      className="relative isolate flex min-h-[100svh] flex-col items-center px-5 pb-44 pt-32 sm:pt-40"
    >
      <Subah />
      <div className="relative z-10 flex w-full max-w-[760px] flex-col items-center text-center">
        <a
          href="#rates"
          style={d(0)}
          className="rise group inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] py-1.5 pl-4 pr-3 text-[14px] text-fg-muted backdrop-blur-md transition-colors duration-300 hover:border-white/20 hover:text-fg"
        >
          Build free. Publish for {rupees(PUBLISH.amountPaise)}, once.
          <ChevronRight
            aria-hidden="true"
            className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
          />
        </a>
        <h1
          style={d(1)}
          className="rise font-display mt-7 max-w-[16ch] text-[clamp(2.6rem,6.4vw,4.6rem)]"
        >
          Build your business website by chatting.
        </h1>
        <p style={d(2)} className="rise mt-5 max-w-[44ch] text-[1.15rem] leading-relaxed text-fg-muted">
          Describe your shop, clinic or class in one message. OpenDes builds a fast
          site in Hindi or English.
        </p>
        <div style={d(3)} className="rise mt-10 w-full">
          <Composer variant="landing" />
        </div>
        <div style={d(4)} className="rise mt-6">
          <PromptChips />
        </div>
      </div>
    </section>
  );
}
