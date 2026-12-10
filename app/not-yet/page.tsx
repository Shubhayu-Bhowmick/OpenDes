import type { Metadata } from "next";
import Link from "next/link";
import { Subah } from "@/components/ambient/subah";
import { Wordmark } from "@/components/brand/logo";
import { signOut } from "@/app/actions/auth";
import { DISCORD_URL } from "@/lib/community";

export const metadata: Metadata = {
  title: "Opening soon | OpenDes",
  robots: { index: false, follow: false },
};

export default function NotYetPage() {
  return (
    <main className="relative isolate grid min-h-[100svh] place-items-center px-5 py-16">
      <Subah />
      <div className="relative z-10 w-full max-w-[420px] rounded-[28px] border border-line-strong bg-surface-1/80 p-7 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:p-8">
        <Link href="/" aria-label="OpenDes home" className="inline-block rounded-lg">
          <Wordmark />
        </Link>
        <h1 className="font-display mt-8 text-[1.9rem] leading-tight">The builder opens soon</h1>
        <p className="mt-2.5 text-[15.5px] leading-relaxed text-fg-muted">
          OpenDes is waitlist-only for now. Leave your email with what you&apos;d like built, and we&apos;ll build it
          first and send you the link when we open.
        </p>
        <Link
          href="/#start"
          className="mt-7 flex h-12 w-full items-center justify-center rounded-full bg-fg text-[15.5px] font-semibold text-bg transition-colors hover:bg-white"
        >
          Join the waitlist
        </Link>
        <a
          href={DISCORD_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex h-12 w-full items-center justify-center rounded-full bg-[#5865F2] text-[15.5px] font-semibold text-white transition-colors hover:bg-[#4752e0]"
        >
          Follow along on Discord
        </a>
        <form action={signOut} className="mt-3">
          <button
            type="submit"
            className="h-11 w-full rounded-full text-[14.5px] text-fg-muted transition-colors hover:bg-white/[0.05] hover:text-fg"
          >
            Sign out
          </button>
        </form>
      </div>
    </main>
  );
}
