"use client";

import { m } from "motion/react";
import { sendPrompt } from "@/components/composer/prompt-bus";

/** Scrolls back up to the composer and puts the cursor in it. */
export function StartButton({ children }: { children: React.ReactNode }) {
  return (
    <m.button
      type="button"
      whileTap={{ scale: 0.96 }}
      onClick={() => sendPrompt({ scroll: true })}
      className="rounded-full bg-fg px-6 py-3 text-[1rem] font-semibold text-bg shadow-[0_10px_40px_-10px_rgba(255,255,255,0.35)] transition-colors duration-300 hover:bg-white"
    >
      {children}
    </m.button>
  );
}
