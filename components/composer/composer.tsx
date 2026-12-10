"use client";

import {
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, m } from "motion/react";
import { ArrowUp, Check, Loader2, PencilLine } from "lucide-react";
import { createSite } from "@/app/actions/sites";
import { joinWaitlist, type WaitlistState } from "@/app/actions/waitlist";
import { PROMPT_EVENT, type PromptDetail } from "./prompt-bus";

type Lang = "en" | "hi" | "both";
type Step = "write" | "email";

const LANGS: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "hi", label: "हिंदी" },
  { id: "both", label: "Both" },
];

const PLACEHOLDERS = [
  "Sweet shop in Indore. Orders on WhatsApp…",
  "Dental clinic in Nagpur. Patients book a visit…",
  "Physics classes in Lucknow. Free demo class…",
  "Tailoring shop in Surat. Show my price list…",
  "Yoga studio in Rishikesh. Morning batches…",
];

const SOFT = [0.22, 1, 0.36, 1] as const;
const swap = {
  initial: { opacity: 0, filter: "blur(6px)", y: 6 },
  animate: { opacity: 1, filter: "blur(0px)", y: 0 },
  exit: { opacity: 0, filter: "blur(6px)", y: -6 },
  transition: { duration: 0.45, ease: SOFT },
};

const initialState: WaitlistState = { status: "idle", message: "" };
const PENDING_KEY = "od_pending_prompt";

export function Composer({ variant, beta = false }: { variant: "landing" | "app"; beta?: boolean }) {
  const id = useId();
  const [text, setText] = useState("");
  const [lang, setLang] = useState<Lang>("en");
  const [source, setSource] = useState<"hero" | "nav" | "cta">("hero");
  const [step, setStep] = useState<Step>("write");
  const [hint, setHint] = useState(0);
  const [appError, setAppError] = useState<string | null>(null);
  const [creating, startCreate] = useTransition();
  const router = useRouter();
  const [state, formAction, pending] = useActionState(joinWaitlist, initialState);

  const shell = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const email = useRef<HTMLInputElement>(null);

  const ready = text.trim().length >= 3;
  const done = state.status === "ok";

  // Cycle the example placeholder while the box is empty.
  useEffect(() => {
    if (text !== "" || step !== "write") return;
    const timer = setInterval(() => setHint((n) => (n + 1) % PLACEHOLDERS.length), 3400);
    return () => clearInterval(timer);
  }, [text, step]);

  // Put the cursor in the email field when that step opens.
  useEffect(() => {
    if (step === "email" && !done) {
      const timer = setTimeout(() => email.current?.focus({ preventScroll: true }), 260);
      return () => clearTimeout(timer);
    }
  }, [step, done]);

  // Respond to "use this prompt" and "join the waitlist" buttons elsewhere.
  useEffect(() => {
    function onPrompt(event: Event) {
      const detail = (event as CustomEvent<PromptDetail>).detail ?? {};
      if (typeof detail.text === "string") setText(detail.text);
      if (detail.action === "email" && variant === "landing" && !beta) {
        setSource(detail.scroll ? "nav" : "cta");
        setStep("email");
      }
      else setStep("write");
      setAppError(null);

      if (detail.scroll) {
        const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        shell.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
      }
      if (detail.action !== "email") {
        window.setTimeout(() => {
          const node = textarea.current;
          if (!node) return;
          node.focus({ preventScroll: true });
          node.setSelectionRange(node.value.length, node.value.length);
        }, detail.scroll ? 500 : 0);
      }
    }
    window.addEventListener(PROMPT_EVENT, onPrompt);
    return () => window.removeEventListener(PROMPT_EVENT, onPrompt);
  }, [variant, beta]);

  const submitting = useRef(false);

  function build(value: string, language: Lang) {
    // A ref, not state: two quick Enters arrive before the transition starts.
    if (submitting.current) return;
    submitting.current = true;
    setAppError(null);
    startCreate(async () => {
      const result = await createSite(value, language);
      if (result.ok) {
        router.push(`/build/${result.id}`);
      } else if (result.signIn) {
        // Keep the message through Google sign-in; the dashboard picks it up.
        try {
          sessionStorage.setItem(PENDING_KEY, JSON.stringify({ text: value, lang: language }));
        } catch {}
        // A full page load: this route hands over to Google.
        window.location.assign(new URL(`/auth/google?next=${encodeURIComponent("/dashboard")}`, window.location.origin).href);
      } else {
        submitting.current = false;
        setAppError(result.error);
      }
    });
  }

  function submit(event?: FormEvent) {
    event?.preventDefault();
    if (!ready || creating) return;
    // Before launch the landing page collects emails; in the free beta it builds.
    if (variant === "landing" && !beta) {
      setStep("email");
      return;
    }
    build(text, lang);
  }

  // Back from signing in with a message written before it: build it now.
  useEffect(() => {
    if (variant !== "app") return;
    let pending: { text?: unknown; lang?: unknown } | null = null;
    try {
      pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) ?? "null");
    } catch {}
    if (!pending || typeof pending.text !== "string" || pending.text.trim().length < 3) return;
    const value = pending.text;
    const language: Lang = pending.lang === "hi" || pending.lang === "both" ? pending.lang : "en";
    // Removed inside the timer, so StrictMode's first, cancelled run doesn't lose it.
    const timer = setTimeout(() => {
      try {
        sessionStorage.removeItem(PENDING_KEY);
      } catch {}
      setText(value);
      setLang(language);
      build(value, language);
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on arrival
  }, [variant]);

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <div className="w-full">
      <m.div
        ref={shell}
        id={variant === "landing" ? "start" : undefined}
        layout
        style={{ borderRadius: 28 }}
        transition={{ layout: { type: "spring", stiffness: 280, damping: 34 } }}
        className="relative w-full overflow-hidden border border-line-strong bg-surface-1/80 text-left shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-2xl transition-[box-shadow,border-color] duration-500 focus-within:border-white/25 focus-within:shadow-[0_30px_90px_-30px_rgba(74,88,255,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {step === "write" ? (
            <m.form key="write" {...swap} onSubmit={submit}>
              <div className="relative px-5 pt-5 sm:px-6">
                <label htmlFor={`${id}-prompt`} className="sr-only">
                  Describe your business
                </label>
                <textarea
                  ref={textarea}
                  id={`${id}-prompt`}
                  value={text}
                  onChange={(event) => {
                    setText(event.target.value);
                    setAppError(null);
                  }}
                  onKeyDown={onKeyDown}
                  rows={2}
                  maxLength={2000}
                  className="block max-h-[12em] min-h-[3em] w-full resize-none bg-transparent text-[1.0625rem] leading-[1.5] text-fg outline-none [field-sizing:content]"
                />
                {text === "" ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-5 top-5 text-[1.0625rem] leading-[1.5] text-fg-subtle sm:inset-x-6"
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      <m.span key={hint} className="block" {...swap}>
                        {PLACEHOLDERS[hint]}
                      </m.span>
                    </AnimatePresence>
                  </div>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-3 px-3 pb-3 pt-3 sm:px-4">
                <div
                  role="group"
                  aria-label="Site language"
                  className="flex items-center rounded-full bg-bg/50 p-1 ring-1 ring-line"
                >
                  {LANGS.map((item) => {
                    const active = lang === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setLang(item.id)}
                        className={`relative rounded-full px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-300 ${
                          active ? "text-fg" : "text-fg-subtle hover:text-fg-muted"
                        }`}
                      >
                        {active ? (
                          <m.span
                            layoutId={`${id}-lang`}
                            className="absolute inset-0 rounded-full bg-surface-3 ring-1 ring-white/10"
                            transition={{ type: "spring", stiffness: 420, damping: 36 }}
                          />
                        ) : null}
                        <span className="relative">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3">
                  <span className="hidden text-[13px] text-fg-subtle sm:block">
                    {variant === "landing" && beta ? "Free beta · Enter to build" : "Enter to send"}
                  </span>
                  <m.button
                    type="submit"
                    aria-label="Send message"
                    aria-disabled={!ready}
                    whileTap={ready ? { scale: 0.9 } : undefined}
                    className={`grid size-10 place-items-center rounded-full transition-colors duration-300 ${
                      ready
                        ? "bg-fg text-bg hover:bg-white"
                        : "cursor-default bg-surface-3 text-fg-subtle"
                    }`}
                  >
                    {creating ? (
                      <Loader2 className="size-[18px] animate-spin" aria-hidden="true" />
                    ) : (
                      <ArrowUp className="size-[18px]" strokeWidth={2.4} aria-hidden="true" />
                    )}
                  </m.button>
                </div>
              </div>
            </m.form>
          ) : done ? (
            <m.div key="done" {...swap} role="status" className="flex items-start gap-4 p-6">
              <m.span
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 380, damping: 20, delay: 0.1 }}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-mehndi text-bg"
              >
                <Check className="size-5" strokeWidth={2.6} aria-hidden="true" />
              </m.span>
              <div>
                <p className="text-[1.0625rem] font-medium text-fg">{state.message}</p>
                <p className="mt-1 text-[15px] text-fg-muted">
                  One email when it&apos;s ready. Nothing else.
                </p>
              </div>
            </m.div>
          ) : (
            <m.form key="email" {...swap} action={formAction} className="p-4 sm:p-5">
              <input type="hidden" name="prompt" value={text} />
              <input type="hidden" name="language" value={lang} />
              <input type="hidden" name="source" value={source} />
              <input
                name="company"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute -left-[9999px] h-0 w-0 opacity-0"
              />

              {text.trim() !== "" ? (
                <div className="flex items-start gap-3 rounded-[18px] bg-bg/50 p-3 pl-4 ring-1 ring-line">
                  <p className="line-clamp-2 flex-1 text-[15px] leading-snug text-fg-muted">
                    {text}
                  </p>
                  <button
                    type="button"
                    onClick={() => setStep("write")}
                    className="flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[13.5px] font-medium text-fg-muted transition-colors hover:bg-surface-3 hover:text-fg"
                  >
                    <PencilLine className="size-3.5" aria-hidden="true" />
                    Edit
                  </button>
                </div>
              ) : null}

              <p className="mt-4 px-1 text-[1.0625rem] leading-snug text-fg">
                OpenDes isn&apos;t open yet. Leave your email and we&apos;ll build
                {text.trim() !== "" ? " this site" : " your site"} first, free, then send you the link.
                No subscription.
              </p>

              <div className="mt-4 flex items-center gap-2 rounded-full bg-bg/60 p-1.5 ring-1 ring-line-strong transition-shadow focus-within:ring-white/30">
                <label htmlFor={`${id}-email`} className="sr-only">
                  Your email
                </label>
                <input
                  ref={email}
                  id={`${id}-email`}
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  placeholder="you@yourbusiness.in"
                  aria-invalid={state.status === "error"}
                  aria-describedby={`${id}-email-message`}
                  className="min-w-0 flex-1 bg-transparent px-3.5 text-[1rem] text-fg outline-none placeholder:text-fg-subtle"
                />
                <m.button
                  type="submit"
                  disabled={pending}
                  whileTap={{ scale: 0.96 }}
                  className="shrink-0 rounded-full bg-fg px-4 py-2.5 text-[15px] font-semibold text-bg transition-colors hover:bg-white disabled:opacity-60"
                >
                  {pending ? "Saving…" : "Join waitlist"}
                </m.button>
              </div>
              <p
                id={`${id}-email-message`}
                aria-live="polite"
                className={`mt-2.5 px-2 text-[13.5px] ${
                  state.status === "error" ? "text-destructive" : "text-fg-subtle"
                }`}
              >
                {state.status === "error"
                  ? state.message
                  : "We only use your email to send the link."}
              </p>
            </m.form>
          )}
        </AnimatePresence>
      </m.div>

      <AnimatePresence initial={false}>
        {appError ? (
          <m.p
            key="error"
            role="alert"
            {...swap}
            className="mt-3 text-center text-[14px] text-destructive"
          >
            {appError}
          </m.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
