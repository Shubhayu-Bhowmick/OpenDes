"use client";

import { useCallback, useEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "motion/react";
import {
  ArrowLeft,
  ArrowUp,
  Check,
  Code2,
  Coins,
  Copy,
  Eye,
  ExternalLink,
  History,
  Loader2,
  MessageSquare,
  Monitor,
  RotateCcw,
  Smartphone,
  Sparkles,
  Undo2,
  Wrench,
} from "lucide-react";
import { getBillingState, type BillingState } from "@/app/actions/billing";
import { listVersions, publishSite, restoreVersion, type VersionRow } from "@/app/actions/sites";
import { LogoMark } from "@/components/brand/logo";
import { CREDIT_COST } from "@/lib/billing/plans";
import { isRedesign } from "@/lib/llm/intent";
import { parseOutput, splitStream, type FinalResult, type PlanSummary } from "@/lib/site/protocol";
import { CheckoutDialog, type CheckoutMode } from "./checkout-dialog";
import { PreviewFrame, type PreviewReport } from "./preview-frame";

type Message = { role: "user" | "assistant"; content: string };
type Device = "phone" | "desktop";
type Pane = "preview" | "code";

export type BuilderInitial = {
  id: string;
  slug: string | null;
  html: string | null;
  messages: Message[];
  published: boolean;
  unpublishedChanges: boolean;
  demo: boolean;
  billing: BillingState;
  /** Outcome of a PayU payment, when coming back from PayU. */
  payment: string | null;
};

const SOFT = [0.22, 1, 0.36, 1] as const;
const DEFAULT_SUGGESTIONS = ["Our shop is called …", "Our phone number is …", "Make it feel more premium"];
const OUR_STYLE = /<style data-opendes="tailwind">[\s\S]*?<\/style>/g;

type Mode = "build" | "redesign" | "edit";
type Request = { message?: string; resume: boolean; mode: Mode };

type Run = {
  mode: Mode;
  startedAt: number;
  chars: number;
  reply: string;
  page: string | null;
  edits: number;
  status: string | null;
  planning: boolean;
  plan: PlanSummary | null;
  notice: string | null;
};

type Stage = { label: string; detail: string };

const STAGES: Record<Mode, Stage[]> = {
  build: [
    { label: "Reading your request", detail: "Sending your brief to the designer" },
    { label: "Planning the design", detail: "Choosing layout, colours and type for this business" },
    { label: "Writing the code", detail: "HTML and Tailwind, streaming into the preview" },
    { label: "Checking the page", detail: "Facts, links, phone numbers and mobile layout" },
    { label: "Finishing up", detail: "Compiling styles and saving this version" },
  ],
  redesign: [
    { label: "Reading your request", detail: "Looking at your page and what you asked for" },
    { label: "Planning the new look", detail: "Keeping your content, rethinking the design" },
    { label: "Writing the code", detail: "The new page streams into the preview" },
    { label: "Checking the page", detail: "Facts, links, phone numbers and mobile layout" },
    { label: "Finishing up", detail: "Compiling styles and saving this version" },
  ],
  edit: [
    { label: "Reading your request", detail: "Finding the right part of the page" },
    { label: "Making the changes", detail: "Small, exact edits to the page" },
    { label: "Checking the page", detail: "Making sure nothing else broke" },
    { label: "Finishing up", detail: "Saving this version" },
  ],
};

/** Which stage a run is at, worked out from what has streamed so far. */
function stageOf(run: Run): { index: number; fixing: boolean } {
  const steps = STAGES[run.mode].length;
  const fixing = run.status?.startsWith("Fixing") ?? false;
  if (run.status?.startsWith("Finishing")) return { index: steps - 1, fixing };
  if (run.status) return { index: steps - 2, fixing };
  if (run.mode === "edit") return { index: run.chars > 0 ? 1 : 0, fixing };
  if (run.page !== null) return { index: 2, fixing };
  return { index: run.planning || run.plan || run.chars > 0 ? 1 : 0, fixing };
}

function useElapsed(since: number) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.floor((now - since) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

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

const safeParse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

function PlanCard({ plan }: { plan: PlanSummary }) {
  return (
    <m.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: SOFT }}
      className="mt-2 rounded-[12px] bg-bg/50 p-3 ring-1 ring-line"
    >
      <p className="text-[13.5px] font-semibold text-fg">“{plan.name}”</p>
      <p className="mt-1 text-[12.5px] leading-relaxed text-fg-muted">{plan.idea}</p>
      <div className="mt-2.5 flex items-center gap-2">
        <span className="flex -space-x-1">
          {plan.palette.slice(0, 6).map((hex) => (
            <span key={hex} className="size-4 rounded-full ring-2 ring-surface-2" style={{ background: hex }} />
          ))}
        </span>
        {plan.display ? <span className="truncate text-[12px] text-fg-subtle">{plan.display.replace(/\s*\(.*\)$/, "")}</span> : null}
      </div>
    </m.div>
  );
}

function CodeTail({ code }: { code: string }) {
  // The last few lines being written, so the owner can see real work happening.
  const lines = code.slice(-600).split("\n").slice(-8);
  return (
    <div className="relative mt-3 flex h-[112px] flex-col justify-end overflow-hidden rounded-[12px] bg-[#0b0c12] px-3 py-2.5 ring-1 ring-white/[0.06]">
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-gradient-to-b from-[#0b0c12] to-transparent" />
      <pre className="whitespace-pre-wrap break-all font-mono text-[11px] leading-[1.55] text-[#9da3c7]">
        {lines.join("\n").trimStart()}
        <span className="ml-0.5 inline-block h-3 w-1.5 animate-pulse bg-haldi align-middle" />
      </pre>
    </div>
  );
}

function RunCard({ run }: { run: Run }) {
  const steps = STAGES[run.mode];
  const { index, fixing } = stageOf(run);
  const elapsed = useElapsed(run.startedAt);
  const writing = run.page !== null && index === 2 && run.mode !== "edit";
  return (
    <m.div
      initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.4, ease: SOFT }}
      className="rounded-[18px] border border-line bg-surface-2 p-4"
      aria-live="polite"
    >
      <div className="flex items-center justify-between text-[12.5px] text-fg-subtle">
        <span className="flex items-center gap-1.5">
          <Sparkles className="size-3.5 text-haldi" aria-hidden="true" />
          {run.mode === "build" ? "Building your site" : run.mode === "redesign" ? "Redesigning" : "Updating"}
        </span>
        <span className="tabular-nums">{elapsed}</span>
      </div>

      <ol className="mt-3 space-y-2.5">
        {steps.map((step, i) => {
          const done = i < index;
          const current = i === index;
          const label = current && fixing ? "Fixing small problems" : step.label;
          return (
            <li key={step.label} className="flex gap-3">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center">
                {done ? (
                  <m.span
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className="grid size-5 place-items-center rounded-full bg-mehndi/20 text-mehndi"
                  >
                    <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                  </m.span>
                ) : current ? (
                  <Loader2 className="size-4 animate-spin text-haldi" aria-hidden="true" />
                ) : (
                  <span className="size-1.5 rounded-full bg-white/20" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-[14px] ${current ? "font-medium text-fg" : done ? "text-fg-muted" : "text-fg-subtle"}`}>
                  {label}
                  {current && writing ? (
                    <span className="ml-2 text-[12.5px] font-normal tabular-nums text-fg-subtle">
                      {((run.page?.length ?? 0) / 1000).toFixed(1)} KB
                    </span>
                  ) : null}
                  {current && run.mode === "edit" && run.edits > 0 ? (
                    <span className="ml-2 text-[12.5px] font-normal text-fg-subtle">
                      {run.edits} {run.edits === 1 ? "edit" : "edits"}
                    </span>
                  ) : null}
                </p>
                {current && !(i === 1 && run.plan) ? <p className="mt-0.5 text-[12.5px] text-fg-subtle">{step.detail}</p> : null}
                {i === 1 && run.plan && run.mode !== "edit" ? <PlanCard plan={run.plan} /> : null}
                {current && writing && run.page ? <CodeTail code={run.page} /> : null}
              </div>
            </li>
          );
        })}
      </ol>

      {run.notice ? (
        <p role="status" className="mt-3 rounded-[10px] bg-haldi/10 px-3 py-2 text-[13px] text-haldi">
          {run.notice}
        </p>
      ) : null}
      {run.reply ? <p className="mt-3 border-t border-line pt-3 text-[14px] text-fg-muted">{run.reply}</p> : null}
    </m.div>
  );
}

/** Shown in the preview before the first line of the page exists. */
function Blueprint({ label }: { label: string }) {
  const bar = "rounded-full bg-white/[0.07]";
  return (
    <div className="relative h-full overflow-hidden bg-surface-1">
      <div className="space-y-6 p-6 opacity-80">
        <div className="flex items-center justify-between">
          <div className={`h-3 w-24 ${bar}`} />
          <div className={`h-7 w-16 ${bar}`} />
        </div>
        <div className="space-y-3 pt-10">
          <div className={`h-6 w-11/12 ${bar}`} />
          <div className={`h-6 w-4/5 ${bar}`} />
          <div className={`h-6 w-2/3 ${bar}`} />
        </div>
        <div className="space-y-2">
          <div className={`h-2.5 w-full ${bar}`} />
          <div className={`h-2.5 w-5/6 ${bar}`} />
        </div>
        <div className={`h-10 w-40 ${bar}`} />
        <div className="grid grid-cols-2 gap-3 pt-6">
          <div className="h-24 rounded-2xl bg-white/[0.05]" />
          <div className="h-24 rounded-2xl bg-white/[0.05]" />
        </div>
      </div>
      <div className="builder-sweep absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
      <div className="absolute inset-x-0 bottom-8 flex justify-center">
        <span className="flex items-center gap-2 rounded-full bg-bg/80 px-4 py-2 text-[13px] text-fg-muted ring-1 ring-line backdrop-blur">
          <Loader2 className="size-3.5 animate-spin text-haldi" aria-hidden="true" />
          {label}
        </span>
      </div>
    </div>
  );
}

/* ---------- builder ---------- */

export function Builder({ initial }: { initial: BuilderInitial }) {
  const [html, setHtml] = useState<string | null>(initial.html);
  const [messages, setMessages] = useState<Message[]>(initial.messages);
  const [input, setInput] = useState("");
  const [device, setDevice] = useState<Device>("phone");
  const [pane, setPane] = useState<Pane>("preview");
  const [view, setView] = useState<"chat" | "preview">("preview");
  const [run, setRun] = useState<Run | null>(null);
  const [failed, setFailed] = useState<{ text: string; retry: Request } | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_SUGGESTIONS);
  const [alternates, setAlternates] = useState<{ name: string; idea: string }[]>([]);
  const [report, setReport] = useState<PreviewReport | null>(null);
  const [slug, setSlug] = useState(initial.slug);
  const [published, setPublished] = useState(initial.published);
  const [dirty, setDirty] = useState(initial.unpublishedChanges);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishing, startPublish] = useTransition();
  const [billing, setBilling] = useState(initial.billing);
  const [checkout, setCheckout] = useState<CheckoutMode | null>(null);
  const [notice, setNotice] = useState<{ tone: "good" | "bad" | "wait"; text: string } | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [versions, setVersions] = useState<VersionRow[] | null>(null);
  const [restoring, startRestore] = useTransition();

  const started = useRef(false);
  const chatEnd = useRef<HTMLDivElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const codeEnd = useRef<HTMLDivElement>(null);
  const busy = run !== null;

  /* ----- talking to the server ----- */

  const go = useCallback(
    async (request: Request) => {
      setFailed(null);
      setReport(null);
      setRun({
        mode: request.mode,
        startedAt: Date.now(),
        chars: 0,
        reply: "",
        page: null,
        edits: 0,
        status: null,
        planning: false,
        plan: null,
        notice: null,
      });
      let final: FinalResult | null = null;
      // If nothing arrives for 2 minutes, stop waiting and say so.
      const abort = new AbortController();
      let watchdog = setTimeout(() => abort.abort(), 120_000);
      const alive = () => {
        clearTimeout(watchdog);
        watchdog = setTimeout(() => abort.abort(), 120_000);
      };
      try {
        const response = await fetch(`/api/sites/${initial.id}/generate`, {
          method: "POST",
          signal: abort.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request.resume ? { resume: true } : { message: request.message }),
        });
        if (!response.ok || !response.body) {
          const body = (await response.json().catch(() => null)) as { error?: string } | null;
          if (response.status === 402) {
            setRun(null);
            if (billing.paymentsEnabled) setCheckout({ kind: "credits", reason: body?.error });
            else setNotice({ tone: "bad", text: body?.error ?? "You're out of credits." });
            return;
          }
          throw new Error(body?.error ?? "The request failed.");
        }
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let text = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          alive();
          text += value;
          const parts = splitStream(text);
          const parsed = parseOutput(parts.model);
          setRun((current) =>
            current && {
              ...current,
              chars: parts.model.length,
              reply: parsed.reply,
              page: parsed.page,
              edits: parsed.edits.length,
              status: parts.status,
              planning: parts.planning,
              notice: parts.notice,
              plan: parts.plan ? (safeParse(parts.plan) as PlanSummary | null) : null,
            },
          );
          if (parts.done) final = JSON.parse(parts.done) as FinalResult;
        }
      } catch (error) {
        final = {
          ok: false, html: null, versionId: null, reply: "", suggestions: [], repaired: [], issues: [], charged: 0,
          error: abort.signal.aborted
            ? "No answer from the AI for 2 minutes, so this stopped. If it doesn't come back, check the terminal running the app."
            : error instanceof Error
              ? error.message
              : "The connection dropped.",
        };
      } finally {
        clearTimeout(watchdog);
      }

      setRun(null);
      void getBillingState().then(setBilling);
      if (!final || !final.ok) {
        setFailed({ text: final?.error ?? "The connection dropped before the page finished.", retry: request });
        return;
      }
      const result = final;
      if (result.html) setHtml(result.html);
      setMessages((list) => [...list, { role: "assistant", content: result.reply }]);
      setSuggestions(result.suggestions.length ? result.suggestions : DEFAULT_SUGGESTIONS);
      if (result.alternates?.length) setAlternates(result.alternates);
      setVersions(null);
      if (result.versionId && published) setDirty(true);
      if (result.repaired.length) {
        setNotice({
          tone: "good",
          text: `Checked and fixed ${result.repaired.length === 1 ? "a small problem" : `${result.repaired.length} small problems`} automatically.`,
        });
      }
    },
    [initial.id, billing.paymentsEnabled, published],
  );

  // Build the first version as soon as the page opens.
  // React runs effects twice in development (mount, clean up, mount), so the
  // guard lives inside the timer: a cancelled timer never marks it started.
  useEffect(() => {
    if (initial.html !== null || initial.messages.length === 0) return;
    const timer = setTimeout(() => {
      if (started.current) return;
      started.current = true;
      void go({ resume: true, mode: "build" });
    }, 0);
    return () => clearTimeout(timer);
  }, [initial.html, initial.messages.length, go]);

  // Coming back from PayU.
  useEffect(() => {
    const outcome = initial.payment;
    if (!outcome) return;
    window.history.replaceState(null, "", `/build/${initial.id}`);
    const timer = setTimeout(() => {
      if (outcome === "paid") setNotice({ tone: "good", text: "Payment received. Your credits are added." });
      else if (outcome === "pending")
        setNotice({ tone: "wait", text: "PayU is still confirming your payment. Refresh in a minute." });
      else setNotice({ tone: "bad", text: "The payment didn't go through. If money left your account, your bank returns it." });
    }, 300);
    return () => clearTimeout(timer);
  }, [initial.payment, initial.id]);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, busy, failed]);

  useEffect(() => {
    if (pane === "code" && run?.page) codeEnd.current?.scrollIntoView({ block: "end" });
  }, [pane, run?.page]);

  /* ----- actions ----- */

  function costOf(text: string): keyof typeof CREDIT_COST {
    if (!html) return "build";
    return isRedesign(text) ? "redesign" : "edit";
  }

  function send(preset?: string) {
    const text = (preset ?? input).trim();
    if (!text || busy) return;
    const action = costOf(text);
    if (billing.beta) {
      const design = action !== "edit";
      const left = design ? billing.beta.designsLeft : billing.beta.changesLeft;
      if (left <= 0) {
        setNotice({
          tone: "wait",
          text: design
            ? `You've used today's ${billing.beta.designs} free ${billing.beta.designs === 1 ? "design" : "designs"}. Changes to your sites still work, and new designs reset at midnight IST.`
            : `You've used today's ${billing.beta.changes} free ${billing.beta.changes === 1 ? "change" : "changes"}. They reset at midnight IST.`,
        });
        return;
      }
      setBilling((b) =>
        b.beta
          ? { ...b, beta: { ...b.beta, ...(design ? { designsLeft: b.beta.designsLeft - 1 } : { changesLeft: b.beta.changesLeft - 1 }) } }
          : b,
      );
    }
    if (billing.creditsEnforced && billing.balance < CREDIT_COST[action]) {
      if (billing.paymentsEnabled) {
        setCheckout({
          kind: "credits",
          reason: `This uses ${CREDIT_COST[action]} credits and you have ${billing.balance}.`,
        });
      } else {
        setNotice({ tone: "bad", text: "You're out of credits, and buying more isn't set up on this server yet." });
      }
      return;
    }
    setMessages((list) => [...list, { role: "user", content: text }]);
    setInput("");
    if (billing.creditsEnforced) setBilling((b) => ({ ...b, balance: Math.max(0, b.balance - CREDIT_COST[action]) }));
    void go({ message: text, resume: false, mode: action });
  }

  function applySuggestion(text: string) {
    if (text.endsWith("…")) {
      setInput(`${text.slice(0, -1).trimEnd()} `);
      setTimeout(() => {
        const node = textarea.current;
        node?.focus();
        node?.setSelectionRange(node.value.length, node.value.length);
      }, 0);
    } else {
      send(text);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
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

  async function openHistory() {
    setHistoryOpen((open) => !open);
    if (!versions) setVersions(await listVersions(initial.id));
  }

  function restore(versionId: string) {
    startRestore(async () => {
      const result = await restoreVersion(initial.id, versionId);
      if (!result.ok) {
        setNotice({ tone: "bad", text: result.error });
        return;
      }
      setHtml(result.html);
      setMessages((list) => [...list, { role: "assistant", content: "Restored an earlier version." }]);
      setVersions(null);
      setHistoryOpen(false);
      if (published) setDirty(true);
    });
  }

  async function undo() {
    const list = versions ?? (await listVersions(initial.id));
    setVersions(list);
    if (list[1]) restore(list[1].id);
    else setNotice({ tone: "wait", text: "There's no earlier version to go back to yet." });
  }

  const onReport = useCallback((r: PreviewReport) => {
    setReport(r.errors.length || r.overflow ? r : null);
  }, []);

  function fixReported() {
    if (!report) return;
    const problems = [
      ...report.errors.map((e) => `Script error in the page: ${e}`),
      ...(report.overflow ? ["On a 390px-wide phone the page scrolls sideways. Find what's too wide and fix it."] : []),
    ];
    send(`Please fix these problems on the page:\n- ${problems.join("\n- ")}`);
  }

  /* ----- what the preview shows ----- */

  const streamingPage = run?.page ?? null;
  const previewHtml = streamingPage ?? html;
  const codeText = streamingPage ?? (html ? html.replace(OUR_STYLE, "<!-- compiled Tailwind CSS -->") : "");
  const liveUrl = slug && typeof window !== "undefined" ? `${window.location.origin}/s/${slug}` : slug ? `/s/${slug}` : "";
  const title = (html?.match(/<title>([^<]*)<\/title>/i)?.[1] ?? "New site").split(",")[0].trim() || "New site";
  const reportCount = report ? report.errors.length + (report.overflow ? 1 : 0) : 0;

  /* ----- chat ----- */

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
                message.role === "user" ? "rounded-br-[6px] bg-surface-3 text-fg" : "rounded-bl-[6px] text-fg-muted"
              }`}
            >
              {message.content}
            </p>
          </m.div>
        ))}

        {run ? <RunCard run={run} /> : null}

        {failed ? (
          <div role="alert" className="rounded-[16px] border border-destructive/30 bg-destructive/10 p-4 text-[14px] text-fg">
            {failed.text}
            <button
              type="button"
              onClick={() => void go(html === null ? { resume: true, mode: "build" } : failed.retry)}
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
        {!busy && html ? (
          <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
            {report ? (
              <button
                type="button"
                onClick={fixReported}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-haldi/40 bg-haldi/10 px-3 py-1 text-[13px] text-haldi transition-colors hover:bg-haldi/20"
              >
                <Wrench className="size-3.5" aria-hidden="true" />
                Fix {reportCount} preview {reportCount === 1 ? "issue" : "issues"}
              </button>
            ) : null}
            {alternates.map((a) => (
              <button
                key={a.name}
                type="button"
                title={a.idea}
                onClick={() => {
                  setAlternates((list) => list.filter((x) => x.name !== a.name));
                  send(`Redesign it in the "${a.name}" direction: ${a.idea}`);
                }}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-neel/40 bg-neel/10 px-3 py-1 text-[13px] text-fg transition-colors hover:bg-neel/20"
              >
                <Sparkles className="size-3.5 text-haldi" aria-hidden="true" />
                Try “{a.name}”
              </button>
            ))}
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
            ref={textarea}
            id="builder-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            maxLength={2000}
            disabled={html === null && busy}
            placeholder={html ? "Ask for a change, or add details…" : "Designing your first version…"}
            className="block max-h-[10em] min-h-[3em] w-full resize-none bg-transparent px-4 pt-3 text-[15px] leading-[1.5] text-fg outline-none placeholder:text-fg-subtle [field-sizing:content] disabled:opacity-60"
          />
          <div className="flex items-center justify-between px-2.5 pb-2.5">
            <span className="px-1.5 text-[12.5px] text-fg-subtle">
              {billing.beta
                ? `Free beta · ${billing.beta.model}`
                : html && input.trim() && billing.creditsEnforced
                  ? `Uses ${CREDIT_COST[costOf(input)]} ${CREDIT_COST[costOf(input)] === 1 ? "credit" : "credits"}`
                  : "Enter to send"}
            </span>
            <m.button
              type="button"
              onClick={() => send()}
              whileTap={{ scale: 0.9 }}
              aria-label="Send"
              disabled={busy || !input.trim()}
              className="grid size-9 place-items-center rounded-full bg-fg text-bg transition-opacity disabled:opacity-30"
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowUp className="size-4" strokeWidth={2.5} aria-hidden="true" />
              )}
            </m.button>
          </div>
        </div>
      </div>
    </section>
  );

  /* ----- preview ----- */

  const editingWithoutPage = busy && run !== null && run.page === null && html !== null;
  const phoneFrame = device === "phone" && pane === "preview";
  const preview = (
    <section
      aria-label="Preview"
      className="relative flex min-h-0 flex-1 flex-col items-stretch overflow-hidden bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:20px_20px] p-4 sm:p-6"
    >
      <div className="flex min-h-0 flex-1 justify-center">
        <m.div
          layout
          transition={{ type: "spring", stiffness: 220, damping: 32 }}
          style={{ borderRadius: phoneFrame ? 46 : 16 }}
          className={`relative flex min-h-0 flex-col overflow-hidden bg-[#05060a] shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)] ring-1 ring-white/10 ${
            phoneFrame ? "h-full max-h-[860px] w-[min(100%,400px)] p-[10px]" : "h-full w-full"
          }`}
        >
          {!phoneFrame ? (
            <div className="flex h-10 shrink-0 items-center gap-3 border-b border-white/10 bg-surface-1 px-4">
              <span className="flex gap-1.5" aria-hidden="true">
                <span className="size-2.5 rounded-full bg-white/15" />
                <span className="size-2.5 rounded-full bg-white/15" />
                <span className="size-2.5 rounded-full bg-white/15" />
              </span>
              <span className="mx-auto truncate rounded-full bg-bg/60 px-4 py-1 text-[12.5px] text-fg-subtle">
                {pane === "code" ? "index.html" : slug ? `opendes / s / ${slug}` : "Preview"}
              </span>
            </div>
          ) : null}

          <div className={`relative min-h-0 flex-1 overflow-hidden ${phoneFrame ? "rounded-[36px]" : ""}`}>
            {pane === "code" ? (
              <div className="h-full overflow-auto bg-[#0b0c12] p-4">
                <pre className="whitespace-pre-wrap break-words font-mono text-[12px] leading-[1.55] text-[#c9cbe0]">
                  {codeText || "The page's HTML shows here once it's written."}
                </pre>
                <div ref={codeEnd} />
              </div>
            ) : previewHtml ? (
              <PreviewFrame html={previewHtml} streaming={streamingPage !== null} onReport={onReport} />
            ) : run ? (
              <Blueprint label={STAGES[run.mode][stageOf(run).index].label} />
            ) : (
              <div className="grid h-full place-items-center bg-surface-1 p-6 text-center">
                <div>
                  <p className="text-[15px] text-fg-muted">{failed ? "The first version didn't finish." : "Ready to build your site."}</p>
                  <button
                    type="button"
                    onClick={() => void go({ resume: true, mode: "build" })}
                    className="mt-4 rounded-full bg-fg px-4 py-2 text-[14px] font-semibold text-bg"
                  >
                    {failed ? "Try again" : "Build my site"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* What's happening, over the page while it's built or changed. */}
          <AnimatePresence>
            {run && previewHtml && pane === "preview" ? (
              <m.div
                key="live"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.3, ease: SOFT }}
                className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center"
              >
                <span className="flex items-center gap-2 rounded-full bg-bg/85 px-4 py-2 text-[13px] text-fg shadow-lg ring-1 ring-line backdrop-blur">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-haldi opacity-60" />
                    <span className="relative inline-flex size-2 rounded-full bg-haldi" />
                  </span>
                  {stageOf(run).fixing ? "Fixing small problems" : STAGES[run.mode][stageOf(run).index].label}
                  {streamingPage ? (
                    <span className="tabular-nums text-fg-subtle">· {(streamingPage.length / 1000).toFixed(1)} KB</span>
                  ) : null}
                </span>
              </m.div>
            ) : null}
          </AnimatePresence>

          {/* Small edits: keep the page visible with a soft working sweep. */}
          <AnimatePresence>
            {editingWithoutPage && pane === "preview" ? (
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ borderRadius: phoneFrame ? 46 : 16 }}
              >
                <div className="absolute inset-0 bg-black/10 backdrop-blur-[1.5px]" />
                <div className="builder-sweep absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
              </m.div>
            ) : null}
          </AnimatePresence>
        </m.div>
      </div>
    </section>
  );

  return (
    <div className="flex h-[100svh] flex-col bg-bg text-fg">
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
          <span className="truncate text-[15px] font-semibold">{title}</span>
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

        <div className="hidden items-center gap-2 lg:flex">
          <Segmented
            id="pane"
            value={pane}
            onChange={setPane}
            options={[
              { value: "preview", label: "Preview", icon: Eye },
              { value: "code", label: "Code", icon: Code2 },
            ]}
          />
          {pane === "preview" ? (
            <Segmented
              id="device"
              value={device}
              onChange={setDevice}
              options={[
                { value: "phone", label: "Phone", icon: Smartphone },
                { value: "desktop", label: "Desktop", icon: Monitor },
              ]}
            />
          ) : null}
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
          {billing.beta ? (
            <span
              title={`Free beta on ${billing.beta.model}. Today: ${billing.beta.designsLeft} of ${billing.beta.designs} new designs and ${billing.beta.changesLeft} of ${billing.beta.changes} changes left.`}
              className="hidden items-center gap-1.5 rounded-full bg-haldi/10 px-3 py-1.5 text-[13px] text-haldi ring-1 ring-haldi/25 sm:flex"
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              Free beta
              <span className="text-fg-subtle">
                · {billing.beta.designsLeft} {billing.beta.designsLeft === 1 ? "design" : "designs"} left today
              </span>
            </span>
          ) : null}
          {billing.creditsEnforced ? (
            <button
              type="button"
              onClick={() => billing.paymentsEnabled && setCheckout({ kind: "credits" })}
              title={`${billing.balance} credits left. A change uses ${CREDIT_COST.edit}, a redesign ${CREDIT_COST.redesign}, a new site ${CREDIT_COST.build}.`}
              className="hidden items-center gap-1.5 rounded-full bg-white/[0.05] px-3 py-1.5 text-[13.5px] text-fg-muted ring-1 ring-line transition-colors hover:text-fg sm:flex"
            >
              <Coins className="size-4 text-haldi" aria-hidden="true" />
              {billing.balance}
              <span className="sr-only">credits left. Get more credits.</span>
            </button>
          ) : null}
          {html ? (
            <>
              <button
                type="button"
                onClick={() => void undo()}
                disabled={busy || restoring}
                title="Undo the last change"
                aria-label="Undo the last change"
                className="hidden size-9 place-items-center rounded-full text-fg-muted transition-colors hover:bg-white/[0.06] hover:text-fg disabled:opacity-40 sm:grid"
              >
                <Undo2 className="size-[18px]" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => void openHistory()}
                aria-expanded={historyOpen}
                title="Version history"
                aria-label="Version history"
                className="hidden size-9 place-items-center rounded-full text-fg-muted transition-colors hover:bg-white/[0.06] hover:text-fg sm:grid"
              >
                <History className="size-[18px]" aria-hidden="true" />
              </button>
            </>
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
            disabled={!html || busy || publishing || (published && !dirty)}
            className="flex items-center gap-1.5 rounded-full bg-fg px-4 py-2 text-[14px] font-semibold text-bg transition-opacity disabled:opacity-40"
          >
            {publishing ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {published ? (dirty ? "Publish changes" : "Published") : "Publish"}
          </m.button>

          <AnimatePresence>
            {historyOpen ? (
              <m.div
                role="dialog"
                aria-label="Version history"
                initial={{ opacity: 0, y: -8, scale: 0.97, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, scale: 0.98, filter: "blur(4px)" }}
                transition={{ duration: 0.3, ease: SOFT }}
                className="absolute right-0 top-12 z-50 w-[min(92vw,340px)] rounded-[20px] border border-line-strong bg-surface-1/95 p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur-2xl"
              >
                <p className="px-3 pb-1 pt-2 text-[13px] font-medium text-fg-subtle">Versions, newest first</p>
                {!versions ? (
                  <p className="flex items-center gap-2 px-3 py-3 text-[14px] text-fg-muted">
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Loading
                  </p>
                ) : (
                  <ul className="max-h-[50vh] overflow-y-auto">
                    {versions.map((v, i) => (
                      <li key={v.id} className="flex items-center gap-3 rounded-[12px] px-3 py-2.5 hover:bg-white/[0.04]">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] text-fg">{v.note || "Version"}</p>
                          <p className="text-[12px] text-fg-subtle">
                            {new Date(v.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                          </p>
                        </div>
                        {i === 0 ? (
                          <span className="text-[12px] text-fg-subtle">Current</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => restore(v.id)}
                            disabled={restoring || busy}
                            className="rounded-full border border-line-strong px-2.5 py-1 text-[12.5px] text-fg transition-colors hover:bg-surface-3 disabled:opacity-40"
                          >
                            Restore
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </m.div>
            ) : null}
          </AnimatePresence>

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
                  <a
                    href={`/s/${slug}`}
                    target="_blank"
                    rel="noopener"
                    className="flex items-center gap-1.5 rounded-full bg-fg px-4 py-2 text-[14px] font-semibold text-bg"
                  >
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
