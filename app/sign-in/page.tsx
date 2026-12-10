import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Subah } from "@/components/ambient/subah";
import { Wordmark } from "@/components/brand/logo";
import { authEnabled, currentUser, safeNext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Sign in | OpenDes",
  robots: { index: false, follow: false },
};

const ERRORS: Record<string, string> = {
  cancelled: "Sign-in was cancelled. Choose an account to carry on.",
  expired: "That sign-in link expired. Try again.",
  google: "Google didn't confirm the sign-in. Try again.",
  email: "That Google account has no verified email. Use another account.",
  server: "We couldn't sign you in just now. Try again in a minute.",
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" className="size-[18px]" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}

async function SignInPanel({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  const query = await searchParams;
  const next = safeNext(typeof query.next === "string" ? query.next : null);
  const error = typeof query.error === "string" ? ERRORS[query.error] : undefined;
  if (!authEnabled() || (await currentUser())) redirect(next);

  return (
    <>
      {error ? (
        <p role="alert" className="mt-6 rounded-[14px] bg-destructive/10 px-4 py-3 text-[14.5px] leading-snug text-destructive ring-1 ring-destructive/25">
          {error}
        </p>
      ) : null}
      <a
        href={`/auth/google?next=${encodeURIComponent(next)}`}
        className="mt-7 flex h-12 w-full items-center justify-center gap-3 rounded-full bg-white text-[15.5px] font-semibold text-[#1f1f1f] transition-[background-color,transform] duration-200 hover:bg-white/90 active:scale-[0.98]"
      >
        <GoogleMark />
        Continue with Google
      </a>
    </>
  );
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <main className="relative isolate grid min-h-[100svh] place-items-center px-5 py-16">
      <Subah />
      <div className="relative z-10 w-full max-w-[400px] rounded-[28px] border border-line-strong bg-surface-1/80 p-7 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:p-8">
        <Link href="/" aria-label="OpenDes home" className="inline-block rounded-lg">
          <Wordmark />
        </Link>
        <h1 className="font-display mt-8 text-[1.9rem] leading-tight">Sign in to build</h1>
        <p className="mt-2.5 text-[15.5px] leading-relaxed text-fg-muted">
          Your sites and drafts are kept with your Google account, so you can pick up on any device.
        </p>
        <Suspense fallback={<div className="mt-7 h-12 w-full animate-pulse rounded-full bg-white/10" />}>
          <SignInPanel searchParams={searchParams} />
        </Suspense>
        <p className="mt-5 text-[13px] leading-snug text-fg-subtle">
          We only use your name, email and profile photo. No posts, no contacts.
        </p>
      </div>
    </main>
  );
}
