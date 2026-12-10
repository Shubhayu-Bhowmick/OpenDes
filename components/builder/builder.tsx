"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import Link from "next/link";
import { experimental_useObject as useObject } from "@ai-sdk/react";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowLeft,
  ArrowUp,
  Check,
  Coins,
  Copy,
  ExternalLink,
  Loader2,
  MessageSquare,
  Monitor,
  RotateCcw,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { getBillingState, type BillingState } from "@/app/actions/billing";
import { publishSite } from "@/app/actions/sites";
import { CREDIT_COST } from "@/lib/billing/plans";
import { CheckoutDialog, type CheckoutMode } from "./checkout-dialog";
import { LogoMark } from "@/components/brand/logo";
import { SiteRenderer } from "@/components/sections/site-renderer";
import { normalizeSpec, normalizeSuggestions } from "@/lib/spec/normalize";
import { generationSchema, type PartialSite, type SiteSpec } from "@/lib/spec/schema";
import { getTheme } from "@/lib/spec/themes";

type Message = { role: "user" | "assistant"; content: string };
type Device = "phone" | "desktop";

export type BuilderInitial = {
  id: string;
  slug: string | null;
  spec: SiteSpec | null;
  messages: Message[];
  published: boolean;
  unpublishedChanges: boolean;
  demo: boolean;
  billing: BillingState;
  /** Outcome of a PayU payment, when coming back from PayU. */
  payment: string | null;
};

const SOFT = [0.22, 1, 0.36, 1] as const;

const SECTION_LABELS: Record<string, string> = {
  hero: "Headline",
  offerings: "Offerings",
  highlights: "Why choose us",
  about: "About",
  steps: "How it works",
  pricing: "Prices",
  faq: "Questions",
  contact: "Contact",
  cta: "Call to action",
};

/** Shown until the model offers its own next steps. */
const DEFAULT_SUGGESTIONS = ["Our shop is called …", "Our phone number is …", "Make it feel more premium"];

/* ---------- small pieces ---------- */

function Segmented<T extends string>({
  value,
  onChange,
  options,
  id,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon: typeof Monitor }[];
  id: string;
}) {
  return (
    <div className="flex rounded-full bg-bg/60 p-1 ring-1 ring-line">
      {options.map((o) => {
        const active = value === o.value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`relative flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13.5px] font-medium transition-colors duration-300 ${
              active ? "text-fg" : "text-fg-subtle hover:text-fg-muted"
            }`}
          >
            {active ? (
              <m.span
                layoutId={id}
                className="absolute inset-0 rounded-full bg-surface-3 ring-1 ring-white/10"
                transition={{ type: "spring", stiffness: 420, damping: 36 }}
              />
            ) : null}
            <Icon className="relative size-4" aria-hidden="true" />
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function Progress({ site, reply }: { site: PartialSite | undefined; reply?: string }) {
  const sections = (site?.sections ?? []).filter((s) => s?.type);
  const steps = [
    { key: "style", label: site?.theme ? `Style: ${getTheme(site.theme).label}` : "Choosing a style", done: Boolean(site?.theme) },
    ...sections.map((s, i) => ({
      key: `${i}-${s!.type}`,
      label: SECTION_LABELS[s!.type as string] ?? "Section",
      done: i < sections.length - 1,
    })),
  ];
  return (
    <m.div
      initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.4, ease: SOFT }}
      className="rounded-[18px] border border-line bg-surface-2 p-4"
    >
      <p className="flex items-center gap-2 text-[14px] font-medium text-fg">
        <Sparkles className="size-4 text-haldi" aria-hidden="true" />
        Building your site
      </p>
      <ul className="mt-3 space-y-2">
        <AnimatePresence initial={false}>
          {steps.map((step) => (
            <m.li
              key={step.key}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, ease: SOFT }}
              className="flex items-center gap-2.5 text-[14px] text-fg-muted"
            >
              {step.done ? (
                <span className="grid size-[18px] place-items-center rounded-full bg-mehndi/90 text-bg">
                  <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                </span>
              ) : (
                <Loader2 className="size-[18px] animate-spin text-fg-subtle" aria-hidden="true" />
              )}
              {step.label}
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
      {reply ? <p className="mt-3 border-t border-line pt-3 text-[14px] text-fg-muted">{reply}</p> : null}
    </m.div>
  );
}

/* ---------- builder ---------- */

export function Builder({ initial }: { initial: BuilderInitial }) {
  const [spec, setSpec] = useState<SiteSpec | null>(initial.spec);
  const [messages, setMessages] = useState<Message[]>(initial.messages);
  const [input, setInput] = useState("");
  const [device, setDevice] = useState<Device>("phone");
  const [view, setView] = useState<"chat" | "preview">("preview");
  const [failed, setFailed] = useState<{ message?: string; resume: boolean } | null>(null);
  const [slug, setSlug] = useState(initial.slug);
  const [published, setPublished] = useState(initial.published);
  const [dirty, setDirty] = useState(initial.unpublishedChanges);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishing, startPublish] = useTransition();
  const [billing, setBilling] = useState(initial.billing);
  const [checkout, setCheckout] = useState<CheckoutMode | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_SUGGESTIONS);
  const input_ = useRef<HTMLTextAreaElement>(null);
  const [notice, setNotice] = useState<{ tone: "good" | "bad" | "wait"; text: string } | null>(null);

  const pending = useRef<{ message?: string; resume: boolean } | null>(null);
  const started = useRef(false);
  const chatEnd = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);

  const { object, submit, isLoading } = useObject({
    api: `/api/sites/${initial.id}/generate`,
    schema: generationSchema,
    onFinish({ object: result }) {
      const request = pending.current;
      pending.current = null;
      if (!result) {
        setFailed(request ?? { resume: false });
        return;
      }
      void getBillingState().then(setBilling);
      setSpec(normalizeSpec(result.site));
      const next = normalizeSuggestions(result.suggestions);
      setSuggestions(next.length ? next : DEFAULT_SUGGESTIONS);
      setMessages((list) => [...list, { role: "assistant", content: result.reply?.trim() || "Done." }]);
      if (published) setDirty(true);
    },
    onError() {
      setFailed(pending.current ?? { resume: false });
      pending.current = null;
      void getBillingState().then(setBilling);
    },
  });

  const streamingSite = object?.site as PartialSite | undefined;
  const creating = isLoading && spec === null;
  const displaySpec: PartialSite | null = creating ? (streamingSite ?? null) : spec;

  function run(request: { message?: string; resume: boolean }) {
    setFailed(null);
    pending.current = request;
    submit(request.resume ? { resume: true } : { message: request.message });
  }

  // Build the first version as soon as the page opens.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (initial.spec === null && initial.messages.length > 0) {
      pending.current = { resume: true };
      submit({ resume: true });
    }
  }, [initial.spec, initial.messages.length, submit]);

  // Coming back from PayU: show what happened, then tidy the address bar.
  useEffect(() => {
    const outcome = initial.payment;
    if (!outcome) return;
    window.history.replaceState(null, "", `/build/${initial.id}`);
    const timer = setTimeout(() => {
      if (outcome === "paid") {
        setNotice({ tone: "good", text: "Payment received. Your credits are added." });
      } else if (outcome === "pending") {
        setNotice({ tone: "wait", text: "PayU is still confirming your payment. This page updates once it's done; refresh in a minute." });
      } else {
        setNotice({ tone: "bad", text: "The payment didn't go through. If money left your account, your bank returns it. You can try again." });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [initial.payment, initial.id]);

  // Keep the newest message in view.
  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isLoading, failed]);

  function hasCredits(action: keyof typeof CREDIT_COST) {
    if (!billing.creditsEnforced || billing.balance >= CREDIT_COST[action]) return true;
    if (billing.paymentsEnabled) {
      setCheckout({ kind: "credits", reason: `You have ${billing.balance} credits left. A change uses ${CREDIT_COST[action]}.` });
    } else {
      setNotice({ tone: "bad", text: "You're out of credits, and buying more isn't set up on this server yet." });
    }
    return false;
  }

  function applySuggestion(text: string) {
    if (text.endsWith("…")) {
      // The owner finishes the sentence.
      setInput(`${text.slice(0, -1).trimEnd()} `);
      setTimeout(() => {
        const node = input_.current;
        node?.focus();
        node?.setSelectionRange(node.value.length, node.value.length);
      }, 0);
    } else {
      send(text);
    }
  }

  function send(preset?: string) {
    const text = (preset ?? input).trim();
    if (!text || isLoading) return;
    if (!hasCredits(spec ? "edit" : "build")) return;
    setMessages((list) => [...list, { role: "user", content: text }]);
    setInput("");
    if (billing.creditsEnforced) setBilling((b) => ({ ...b, balance: Math.max(0, b.balance - CREDIT_COST[spec ? "edit" : "build"]) }));
    run({ message: text, resume: false });
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  // Links inside the preview shouldn't navigate away; in-page links scroll the frame.
  function onPreviewClick(event: MouseEvent<HTMLDivElement>) {
    const link = (event.target as HTMLElement).closest("a");
    if (!link) return;
    event.preventDefault();
    const href = link.getAttribute("href") ?? "";
    if (href.startsWith("#")) {
      const target = frame.current?.querySelector(href === "#top" ? ".s-root" : href);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function publish() {
    setPublishError(null);
    startPublish(async () => {
      const result = await publishSite(initial.id);
      if (result.ok) {
        setSlug(result.slug);
        setPublished(true);
        setDirty(false);
        setShareOpen(true);
      } else {
        setPublishError(result.error);
      }
    });
  }

  const liveUrl = slug && typeof window !== "undefined" ? `${window.location.origin}/s/${slug}` : slug ? `/s/${slug}` : "";
  const name = spec?.name ?? streamingSite?.name ?? "New site";

  /* ---------- chat panel ---------- */
  const chat = (
    <section aria-label="Chat" className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-5">
        {messages.map((message, index) => (
          <m.div
            key={index}
            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.4, ease: SOFT }}
            className={message.role === "user" ? "flex justify-end" : "flex justify-start"}
          >
            <p
              className={`max-w-[88%] whitespace-pre-wrap rounded-[18px] px-4 py-2.5 text-[15px] leading-relaxed ${
                message.role === "user"
                  ? "rounded-br-[6px] bg-surface-3 text-fg"
                  : "rounded-bl-[6px] text-fg-muted"
              }`}
            >
              {message.content}
            </p>
          </m.div>
        ))}

        {isLoading ? (
          creating ? (
            <Progress site={streamingSite} reply={object?.reply} />
          ) : (
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2.5 px-1 text-[14px] text-fg-muted"
            >
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              {object?.reply ? object.reply : "Making the change…"}
            </m.div>
          )
        ) : null}

        {failed ? (
          <div role="alert" className="rounded-[16px] border border-destructive/30 bg-destructive/10 p-4 text-[14px] text-fg">
            Something went wrong while building. Your message is saved.
            <button
              type="button"
              onClick={() => run(spec === null ? { resume: true } : failed)}
              className="mt-3 flex items-center gap-1.5 rounded-full bg-fg px-3.5 py-1.5 text-[13.5px] font-semibold text-bg"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : null}
        <div ref={chatEnd} />
      </div>

      <div className="border-t border-line p-3">
        {!isLoading && spec ? (
          <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => applySuggestion(s)}
                className="shrink-0 rounded-full border border-line px-3 py-1 text-[13px] text-fg-muted transition-colors hover:border-line-strong hover:text-fg"
              >
                {s}
              </button>
            ))}
          </div>
        ) : null}
        <div className="rounded-[20px] border border-line-strong bg-surface-2 transition-[border-color,box-shadow] duration-300 focus-within:border-white/25 focus-within:shadow-[0_0_0_4px_rgba(74,88,255,0.15)]">
          <label htmlFor="builder-input" className="sr-only">
            Ask for a change
          </label>
          <textarea
            ref={input_}
            id="builder-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            maxLength={2000}
            disabled={spec === null && isLoading}
            placeholder={spec ? "Ask for a change, or add details…" : "Building your first version…"}
            className="block max-h-[10em] min-h-[3em] w-full resize-none bg-transparent px-4 pt-3 text-[15px] leading-[1.5] text-fg outline-none placeholder:text-fg-subtle [field-sizing:content] disabled:opacity-60"
          />
          <div className="flex items-center justify-between px-2.5 pb-2.5">
            <span className="px-1.5 text-[12.5px] text-fg-subtle">Enter to send</span>
            <m.button
              type="button"
              onClick={() => send()}
              whileTap={{ scale: 0.9 }}
              aria-label="Send"
              disabled={isLoading || !input.trim()}
              className="grid size-9 place-items-center rounded-full bg-fg text-bg transition-opacity disabled:opacity-30"
            >
              {isLoading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ArrowUp className="size-4" strokeWidth={2.5} aria-hidden="true" />}
            </m.button>
          </div>
        </div>
      </div>
    </section>
  );

  /* ---------- preview ---------- */
  const preview = (
    <section aria-label="Preview" className="relative flex min-h-0 flex-1 items-stretch justify-center overflow-hidden bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:20px_20px] p-4 sm:p-6">
      <m.div
        layout
        transition={{ type: "spring", stiffness: 220, damping: 32 }}
        style={{ borderRadius: device === "phone" ? 46 : 16 }}
        className={`relative flex min-h-0 flex-col overflow-hidden bg-[#05060a] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)] ring-1 ring-white/10 ${
          device === "phone" ? "h-full max-h-[860px] w-[min(100%,400px)] p-[10px]" : "h-full w-full"
        }`}
      >
        {device === "desktop" ? (
          <div className="flex h-10 shrink-0 items-center gap-3 border-b border-white/10 bg-surface-1 px-4">
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="size-2.5 rounded-full bg-white/15" />
              <span className="size-2.5 rounded-full bg-white/15" />
              <span className="size-2.5 rounded-full bg-white/15" />
            </span>
            <span className="mx-auto truncate rounded-full bg-bg/60 px-4 py-1 text-[12.5px] text-fg-subtle">
              {slug ? `opendes / s / ${slug}` : "Preview"}
            </span>
          </div>
        ) : null}
        <div
          ref={frame}
          onClickCapture={onPreviewClick}
          className={`relative min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white ${device === "phone" ? "rounded-[36px] [scrollbar-width:none]" : ""}`}
        >
          {displaySpec ? (
            <SiteRenderer spec={displaySpec} mode="preview" streaming={creating} />
          ) : (
            <div className="grid h-full place-items-center bg-surface-1 text-[14px] text-fg-subtle">
              <span className="flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Starting…
              </span>
            </div>
          )}
        </div>

        {/* Edits: keep the current site visible with a soft working shimmer. */}
        <AnimatePresence>
          {isLoading && !creating ? (
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{ borderRadius: device === "phone" ? 46 : 16 }}
            >
              <div className="absolute inset-0 bg-black/10 backdrop-blur-[1.5px]" />
              <div className="builder-sweep absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
            </m.div>
          ) : null}
        </AnimatePresence>
      </m.div>
    </section>
  );

  return (
    <div className="flex h-[100svh] flex-col bg-bg text-fg">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/dashboard"
            aria-label="Back to your sites"
            className="grid size-9 shrink-0 place-items-center rounded-full text-fg-muted transition-colors hover:bg-white/[0.06] hover:text-fg"
          >
            <ArrowLeft className="size-[18px]" aria-hidden="true" />
          </Link>
          <LogoMark className="size-6 shrink-0" />
          <span className="truncate text-[15px] font-semibold">{name}</span>
          <span
            className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[12px] font-medium sm:inline ${
              published && !dirty ? "bg-mehndi/15 text-mehndi" : "bg-white/[0.06] text-fg-subtle"
            }`}
          >
            {published ? (dirty ? "Unpublished changes" : "Live") : "Draft"}
          </span>
          {initial.demo ? (
            <span className="hidden shrink-0 rounded-full bg-haldi/15 px-2 py-0.5 text-[12px] font-medium text-haldi md:inline">
              Demo mode
            </span>
          ) : null}
        </div>

        <div className="hidden lg:block">
          <Segmented
            id="device"
            value={device}
            onChange={setDevice}
            options={[
              { value: "phone", label: "Phone", icon: Smartphone },
              { value: "desktop", label: "Desktop", icon: Monitor },
            ]}
          />
        </div>

        <div className="relative flex shrink-0 items-center gap-2">
          <div className="lg:hidden">
            <Segmented
              id="view"
              value={view}
              onChange={setView}
              options={[
                { value: "chat", label: "Chat", icon: MessageSquare },
                { value: "preview", label: "Preview", icon: Smartphone },
              ]}
            />
          </div>
          {billing.creditsEnforced ? (
            <button
              type="button"
              onClick={() => billing.paymentsEnabled && setCheckout({ kind: "credits" })}
              title={`${billing.balance} credits left. A change uses ${CREDIT_COST.edit}, a new site ${CREDIT_COST.build}.`}
              className="hidden items-center gap-1.5 rounded-full bg-white/[0.05] px-3 py-1.5 text-[13.5px] text-fg-muted ring-1 ring-line transition-colors hover:text-fg sm:flex"
            >
              <Coins className="size-4 text-haldi" aria-hidden="true" />
              {billing.balance}
              <span className="sr-only">credits left. Get more credits.</span>
            </button>
          ) : null}
          {published && slug ? (
            <a
              href={`/s/${slug}`}
              target="_blank"
              rel="noopener"
              className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-[14px] text-fg-muted transition-colors hover:bg-white/[0.06] hover:text-fg md:flex"
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              View
            </a>
          ) : null}
          <m.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={publish}
            disabled={!spec || isLoading || publishing || (published && !dirty)}
            className="flex items-center gap-1.5 rounded-full bg-fg px-4 py-2 text-[14px] font-semibold text-bg transition-opacity disabled:opacity-40"
          >
            {publishing ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {published
              ? dirty
                ? "Publish changes"
                : "Published"
              : "Publish"}
          </m.button>

          <AnimatePresence>
            {shareOpen && slug ? (
              <m.div
                role="dialog"
                aria-label="Your site is live"
                initial={{ opacity: 0, y: -8, scale: 0.97, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, scale: 0.98, filter: "blur(4px)" }}
                transition={{ duration: 0.35, ease: SOFT }}
                className="absolute right-0 top-12 z-50 w-[min(92vw,380px)] rounded-[22px] border border-line-strong bg-surface-1/95 p-5 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur-2xl"
              >
                <p className="flex items-center gap-2 text-[16px] font-semibold">
                  <span className="grid size-6 place-items-center rounded-full bg-mehndi text-bg">
                    <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                  </span>
                  Your site is live
                </p>
                <p className="mt-1.5 text-[14px] text-fg-muted">Share this link on WhatsApp, Google Maps and Instagram.</p>
                <div className="mt-4 flex items-center gap-2 rounded-full bg-bg/60 p-1.5 pl-4 ring-1 ring-line">
                  <span className="min-w-0 flex-1 truncate text-[13.5px] text-fg">{liveUrl}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(liveUrl).catch(() => {});
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1600);
                    }}
                    className="flex items-center gap-1.5 rounded-full bg-surface-3 px-3 py-1.5 text-[13px] font-medium"
                  >
                    {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  <button type="button" onClick={() => setShareOpen(false)} className="rounded-full px-3.5 py-2 text-[14px] text-fg-muted hover:text-fg">
                    Close
                  </button>
                  <a href={`/s/${slug}`} target="_blank" rel="noopener" className="flex items-center gap-1.5 rounded-full bg-fg px-4 py-2 text-[14px] font-semibold text-bg">
                    Open site
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              </m.div>
            ) : null}
          </AnimatePresence>
          {publishError ? (
            <p role="alert" className="absolute right-0 top-12 w-64 rounded-xl bg-destructive/15 p-3 text-[13px] text-fg">
              {publishError}
            </p>
          ) : null}
        </div>
      </header>

      <AnimatePresence>
        {notice ? (
          <m.div
            role="status"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: SOFT }}
            className="overflow-hidden"
          >
            <div
              className={`flex items-center justify-between gap-4 border-b px-4 py-2.5 text-[14px] ${
                notice.tone === "good"
                  ? "border-mehndi/30 bg-mehndi/10"
                  : notice.tone === "wait"
                    ? "border-haldi/30 bg-haldi/10"
                    : "border-destructive/30 bg-destructive/10"
              }`}
            >
              <span>{notice.text}</span>
              <button type="button" onClick={() => setNotice(null)} className="shrink-0 text-fg-muted hover:text-fg">
                Dismiss
              </button>
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>

      <CheckoutDialog
        mode={checkout}
        siteId={initial.id}
        testMode={billing.testMode}
        currency={billing.currency}
        packs={billing.packs}
        onClose={() => setCheckout(null)}
      />

      <div className="flex min-h-0 flex-1">
        <div className={`min-h-0 w-full flex-col border-line lg:flex lg:w-[400px] lg:shrink-0 lg:border-r ${view === "chat" ? "flex" : "hidden"}`}>
          {chat}
        </div>
        <div className={`min-h-0 flex-1 lg:flex ${view === "preview" ? "flex" : "hidden"}`}>{preview}</div>
      </div>
    </div>
  );
}

export function BuilderSkeleton() {
  return (
    <div className="flex h-[100svh] flex-col bg-bg">
      <div className="h-14 border-b border-line" />
      <div className="flex flex-1">
        <div className="hidden w-[400px] border-r border-line lg:block" />
        <div className="grid flex-1 place-items-center">
          <Loader2 className="size-5 animate-spin text-fg-subtle" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
