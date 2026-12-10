"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, m } from "motion/react";
import {
  CreditCard,
  Globe,
  LayoutGrid,
  Menu,
  Search,
  SquarePen,
  X,
  type LucideIcon,
} from "lucide-react";
import { LogoMark, Wordmark } from "@/components/brand/logo";
import { WELCOME_CREDITS } from "@/lib/billing/plans";
import { DISCORD_URL } from "@/lib/community";

type Item = { label: string; icon: LucideIcon; href?: string };

const NAV: Item[] = [
  { label: "New site", icon: SquarePen, href: "/dashboard" },
  { label: "Search", icon: Search },
  { label: "My sites", icon: LayoutGrid },
  { label: "Domains", icon: Globe },
  { label: "Billing", icon: CreditCard },
];

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-0.5">
      {NAV.map(({ label, icon: Icon, href }) => {
        const active = href !== undefined && pathname === href;
        const inner = (
          <>
            {active ? (
              <m.span
                layoutId="sidebar-active"
                className="absolute inset-0 rounded-[12px] bg-surface-3 ring-1 ring-white/[0.06]"
                transition={{ type: "spring", stiffness: 420, damping: 38 }}
              />
            ) : null}
            <Icon className="relative size-[18px]" strokeWidth={1.8} aria-hidden="true" />
            <span className="relative flex-1">{label}</span>
            {href === undefined ? (
              <span className="relative rounded-full bg-white/[0.06] px-2 py-0.5 text-[11.5px] text-fg-subtle">
                Soon
              </span>
            ) : null}
          </>
        );
        const cls = `relative flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] transition-colors duration-300 ${
          active ? "text-fg" : "text-fg-muted"
        }`;
        return (
          <li key={label}>
            {href ? (
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={`${cls} hover:bg-white/[0.04] hover:text-fg`}
              >
                {inner}
              </Link>
            ) : (
              <span aria-disabled="true" className={`${cls} cursor-default opacity-70`}>
                {inner}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

type BodyProps = { onNavigate?: () => void; account: ReactNode; beta: boolean };

function SidebarBody({ onNavigate, account, beta }: BodyProps) {
  return (
    <div className="flex h-full flex-col gap-6 p-3">
      <div className="px-2 pt-2">
        <Link href="/" aria-label="OpenDes home" className="inline-block rounded-lg">
          <Wordmark />
        </Link>
      </div>

      <nav aria-label="App">
        <NavList onNavigate={onNavigate} />
      </nav>

      <div>
        <p className="px-3 text-[13px] font-medium text-fg-subtle">Recent sites</p>
        <p className="mt-2 px-3 text-[14px] leading-snug text-fg-subtle">
          Your sites will show here once you build one.
        </p>
      </div>

      <div className="mt-auto flex flex-col gap-3">
        <div className="relative overflow-hidden rounded-[18px] border border-line bg-surface-2 p-4">
          <div
            aria-hidden="true"
            className="absolute -bottom-10 -right-6 size-32 rounded-full bg-kesar/30 blur-2xl"
          />
          {beta ? (
            <>
              <p className="relative text-[15px] font-semibold">You&apos;re in the free beta</p>
              <p className="relative mt-1 text-[13.5px] leading-snug text-fg-muted">
                Tell us what worked and what didn&apos;t. Every report makes the next version better.
              </p>
              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="relative mt-3 inline-flex rounded-full bg-[#5865F2] px-3.5 py-1.5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#4752e0]"
              >
                Join the Discord
              </a>
            </>
          ) : (
            <>
              <p className="relative text-[15px] font-semibold">No monthly bill</p>
              <p className="relative mt-1 text-[13.5px] leading-snug text-fg-muted">
                Building and publishing are free, with {WELCOME_CREDITS} credits to start. Buy more only when you need
                them; they never expire.
              </p>
            </>
          )}
        </div>
        {account}
      </div>
    </div>
  );
}

export function Sidebar({ account, beta = false }: { account: ReactNode; beta?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Desktop */}
      <aside className="sticky top-0 hidden h-[100svh] w-[264px] shrink-0 lg:block">
        <SidebarBody account={account} beta={beta} />
      </aside>

      {/* Mobile top bar and drawer */}
      <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-bg/70 px-3 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          className="grid size-10 place-items-center rounded-full text-fg-muted hover:bg-white/[0.06] hover:text-fg"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <LogoMark />
        <span className="size-10" />
      </div>

      <AnimatePresence>
        {open ? (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <m.div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={() => setOpen(false)}
            />
            <m.aside
              className="absolute inset-y-2 left-2 w-[280px] rounded-[24px] border border-line bg-surface-1"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", stiffness: 320, damping: 36 }}
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-fg-muted hover:bg-white/[0.06] hover:text-fg"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
              <SidebarBody onNavigate={() => setOpen(false)} account={account} beta={beta} />
            </m.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
