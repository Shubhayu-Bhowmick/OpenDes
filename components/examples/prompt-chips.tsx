"use client";

import { m } from "motion/react";
import { sendPrompt } from "@/components/composer/prompt-bus";
import { CHIPS } from "./data";

export function PromptChips() {
  return (
    <ul aria-label="Try an example" className="flex flex-wrap justify-center gap-2">
      {CHIPS.map(({ chip, prompt }) => (
        <li key={chip}>
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => sendPrompt({ text: prompt })}
            className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[14px] text-fg-muted backdrop-blur-md transition-colors duration-300 hover:border-white/20 hover:bg-white/[0.09] hover:text-fg"
          >
            {chip}
          </m.button>
        </li>
      ))}
    </ul>
  );
}
