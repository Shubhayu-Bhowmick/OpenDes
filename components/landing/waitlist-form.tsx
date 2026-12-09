"use client";

import { useActionState } from "react";
import { joinWaitlist, type WaitlistState } from "@/app/actions/waitlist";

const initial: WaitlistState = { status: "idle", message: "" };

export function WaitlistForm({
  id,
  onDark = false,
}: {
  id: string;
  onDark?: boolean;
}) {
  const [state, formAction, pending] = useActionState(joinWaitlist, initial);
  const inputId = `${id}-email`;
  const messageId = `${id}-message`;

  if (state.status === "ok") {
    return (
      <p
        role="status"
        className={`max-w-md text-lg font-medium ${onDark ? "text-white" : "text-mehndi"}`}
      >
        {state.message}
      </p>
    );
  }

  return (
    <form action={formAction} className="w-full max-w-md">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor={inputId} className="sr-only">
          Your email
        </label>
        <input
          id={inputId}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="you@yourbusiness.in"
          aria-describedby={state.status === "error" ? messageId : undefined}
          aria-invalid={state.status === "error"}
          className="min-w-0 flex-1 rounded-[10px] border-2 border-ink bg-white px-4 py-3 text-ink placeholder:text-ink/50"
        />
        {/* Honeypot: off-screen, skipped by keyboard and screen readers */}
        <input
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
        />
        <button
          type="submit"
          disabled={pending}
          className={`rounded-[10px] px-5 py-3 font-semibold transition-colors disabled:opacity-60 ${
            onDark
              ? "bg-haldi text-ink hover:bg-[#ffc933]"
              : "bg-neel text-white hover:bg-[#1522a0]"
          }`}
        >
          {pending ? "Saving…" : "Join the waitlist"}
        </button>
      </div>
      <p
        id={messageId}
        aria-live="polite"
        className={`mt-3 text-sm ${
          state.status === "error"
            ? onDark
              ? "text-[#ffb4a8]"
              : "text-[#b3261e]"
            : onDark
              ? "text-white/80"
              : "text-muted-foreground"
        }`}
      >
        {state.status === "error"
          ? state.message
          : "One email when it opens. Nothing else."}
      </p>
    </form>
  );
}
