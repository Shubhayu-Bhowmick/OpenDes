"use client";

import { useEffect, useState } from "react";
import { m } from "motion/react";
import { Wordmark } from "@/components/brand/logo";
import { sendPrompt } from "@/components/composer/prompt-bus";
import { DISCORD_URL } from "@/lib/community";

const LINKS = [
  { href: "#examples", label: "Examples" },
  { href: "#how", label: "How it works" },
  { href: "#rates", label: "Rates" },
  { href: "#faq", label: "Questions" },
];

export function Nav({
  beta = false,
  signIn = false,
}: {
  beta?: boolean;
  signIn?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        scrolled
          ? "border-b border-line bg-bg/70 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-6">
        <a href="#top" aria-label="OpenDes, back to top" className="rounded-lg">
          <Wordmark />
        </a>
        <nav aria-label="Page sections" className="hidden md:block">
          <ul className="flex items-center gap-1 text-[15px]">
            {LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="rounded-full px-3.5 py-2 text-fg-muted transition-colors duration-300 hover:bg-white/[0.06] hover:text-fg"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-1.5">
          {beta ? (
            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden rounded-full px-3.5 py-2 text-[15px] text-fg-muted transition-colors duration-300 hover:bg-white/[0.06] hover:text-fg sm:inline-block"
            >
              Discord
            </a>
          ) : null}
          {signIn ? (
            <a
              href="/sign-in?next=/dashboard"
              className="hidden whitespace-nowrap rounded-full px-3.5 py-2 text-[15px] sm:inline-block text-fg-muted transition-colors duration-300 hover:bg-white/[0.06] hover:text-fg"
            >
              Sign in
            </a>
          ) : null}
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() =>
              sendPrompt(
                beta ? { scroll: true } : { action: "email", scroll: true },
              )
            }
            className="whitespace-nowrap rounded-full bg-fg px-4 py-2 text-[15px] font-semibold text-bg transition-colors duration-300 hover:bg-white"
          >
            {beta ? "Try the free beta" : "Join the waitlist"}
          </m.button>
        </div>
      </div>
    </header>
  );
}
