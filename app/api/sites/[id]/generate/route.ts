import { generateText, streamText } from "ai";
import { nanoid } from "nanoid";
import { after } from "next/server";
import { refundCredits, spendCredits } from "@/lib/billing/credits";
import { demoOutput, trickle } from "@/lib/llm/demo";
import { isRedesign } from "@/lib/llm/intent";
import { modelFor } from "@/lib/llm/models";
import { loadPlaybook, pickPlaybook } from "@/lib/llm/playbooks";
import { createPrompt, editPrompt, LANGUAGE, repairPrompt, systemPrompt } from "@/lib/llm/prompt";
import { readOwnerId } from "@/lib/owner";
import { checkPage } from "@/lib/site/check";
import { finalizeHtml, stripCompiledCss } from "@/lib/site/finalize";
import { directionBrief, newLenses, parsePlan, planPrompt, planSystemPrompt, type Plan } from "@/lib/llm/direction";
import { applyEdits, parseOutput, record, RS, type FinalResult, type PlanSummary } from "@/lib/site/protocol";
import { normalizeBrief, normalizeSuggestions } from "@/lib/spec/normalize";
import { sites, type Site } from "@/lib/store/sites";

// Writing a whole page can take a minute or two.
export const maxDuration = 300;

const MAX_MESSAGE = 2000;
const CACHE = { anthropic: { cacheControl: { type: "ephemeral" } } } as const;

// Give up instead of waiting forever: on the first token, on a stalled
// stream, and on the whole call.
// (Our own timers: the SDK's firstChunkMs doesn't cover waiting for the
// response to start, and its totalMs ends the stream without an error.)
const TIMEOUT = {
  page: { first: 90_000, stall: 60_000, total: 290_000 },
  edit: { first: 60_000, stall: 45_000, total: 120_000 },
};

type ApiError = {
  message?: string;
  statusCode?: number;
  responseBody?: string;
  responseHeaders?: Record<string, string>;
  name?: string;
};

/** Anthropic's own error message, when there is one. */
function providerMessage(e: ApiError | null) {
  try {
    const body = JSON.parse(e?.responseBody ?? "") as { error?: { message?: string } };
    return body.error?.message ?? "";
  } catch {
    return e?.responseBody?.slice(0, 200) ?? "";
  }
}

/** A short, readable reason for the terminal and the owner. */
function reason(error: unknown): string {
  const e = (error ?? null) as ApiError | null;
  const status = e?.statusCode;
  const detail = providerMessage(e) || e?.message || String(error);
  if (status === 401 || status === 403) return `The AI key was rejected (${status}). Check ANTHROPIC_API_KEY in .env.local. ${detail}`.trim();
  if (status === 429) return `Anthropic's rate limit for your account was hit: ${detail} Check your limits in the Anthropic Console (Settings, Limits).`;
  if (status === 529 || /overloaded/i.test(detail)) return "Anthropic's servers are overloaded right now.";
  if (status === 400 && /credit balance/i.test(detail)) return "Your Anthropic account is out of API credit. Add credit in the Anthropic Console (Billing).";
  if (status === 404) return `The AI model wasn't found: ${detail}`;
  if (status) return `The AI service returned an error (${status}): ${detail}`.slice(0, 300);
  if (/timeout|timed out|aborted/i.test(detail)) return "The AI took too long to answer.";
  return detail.slice(0, 300);
}

const RETRYABLE = new Set([429, 500, 502, 503, 504, 529]);

/** Seconds to wait before retrying, or null when retrying won't help. */
function retryDelay(error: unknown, attempt: number): number | null {
  const e = (error ?? null) as ApiError | null;
  if (!e?.statusCode || !RETRYABLE.has(e.statusCode)) return null;
  const header = Number(e.responseHeaders?.["retry-after"] ?? NaN);
  const seconds = Number.isFinite(header) ? header : [8, 20][attempt] ?? 20;
  return seconds <= 45 ? Math.max(1, Math.ceil(seconds)) : null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type StreamResult = { text: string; error: unknown; stopped: string | null; outputTokens: number | null; finish: string | null };

/**
 * One streamed model call with our own timers and no hidden retries (the
 * SDK would otherwise retry for up to a minute at a time, silently).
 */
async function streamOnce({
  model,
  system,
  prompt,
  maxOutputTokens,
  limits,
  onDelta,
}: {
  model: NonNullable<ReturnType<typeof modelFor>>;
  system: string;
  prompt: string;
  maxOutputTokens: number;
  limits: { first: number; stall: number; total: number };
  onDelta: (delta: string, text: string) => void;
}): Promise<StreamResult> {
  const abort = new AbortController();
  let stopped: string | null = null;
  let error: unknown = null;
  const stopAfter = (ms: number, why: string) =>
    setTimeout(() => {
      stopped = why;
      abort.abort();
    }, ms);
  const total = stopAfter(limits.total, `The AI didn't finish within ${Math.round(limits.total / 60_000)} minutes.`);
  let idle = stopAfter(limits.first, `The AI didn't start answering within ${limits.first / 1000} seconds.`);
  const started = Date.now();
  let text = "";
  const response = streamText({
    model: model.model,
    abortSignal: abort.signal,
    maxRetries: 0,
    onError: ({ error: e }) => {
      error = e;
    },
    instructions: { role: "system", content: system, providerOptions: CACHE },
    prompt,
    maxOutputTokens,
  });
  try {
    for await (const delta of response.textStream) {
      clearTimeout(idle);
      idle = stopAfter(limits.stall, `The AI stopped writing for ${limits.stall / 1000} seconds.`);
      if (!text) console.info(`generate: ${model.id} first token after ${((Date.now() - started) / 1000).toFixed(1)}s`);
      text += delta;
      onDelta(delta, text);
    }
  } catch (e) {
    error ??= e;
  } finally {
    clearTimeout(idle);
    clearTimeout(total);
  }
  let outputTokens: number | null = null;
  let finish: string | null = null;
  if (!error && !stopped) {
    outputTokens = (await Promise.resolve(response.usage).catch(() => null))?.outputTokens ?? null;
    finish = (await Promise.resolve(response.finishReason).catch(() => null)) ?? null;
    const headers = (await Promise.resolve(response.response).catch(() => null))?.headers ?? {};
    const left = headers["anthropic-ratelimit-output-tokens-remaining"];
    const limit = headers["anthropic-ratelimit-output-tokens-limit"];
    console.info(
      `generate: ${model.id} done in ${((Date.now() - started) / 1000).toFixed(0)}s, ${text.length} chars, ${outputTokens ?? "?"} output tokens, finish ${finish ?? "?"}` +
        (limit ? `, output-token limit ${left}/${limit} per minute left` : ""),
    );
  }
  return { text, error, stopped, outputTokens, finish };
}

/** A failure already explained in words the owner can read. */
class TurnError extends Error {}

function fail(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

const safeJson = (text: string | null) => {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/*
  POST { message } or { resume: true }.

  Streams plain text: the model's tagged output as it's written, then
  control records (protocol.ts): STATUS while checking and repairing, and
  DONE with the final page. The work runs to the end even if the browser
  goes away, and every result is saved as a new version.
*/
export async function POST(request: Request, context: RouteContext<"/api/sites/[id]/generate">) {
  const { id } = await context.params;
  const store = sites();

  const [owner, site] = await Promise.all([readOwnerId(), store.getSite(id)]);
  if (!site || !owner || site.ownerId !== owner) return fail(404, "Site not found.");

  const body = (await request.json().catch(() => null)) as { message?: unknown; resume?: unknown } | null;
  const resume = body?.resume === true;
  let history = await store.getMessages(id);
  let message: string;

  if (resume) {
    if (site.html) return fail(409, "This site is already built.");
    const first = history.find((m) => m.role === "user");
    if (!first) return fail(400, "Nothing to build from.");
    message = first.content;
  } else {
    message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!message) return fail(400, "Write a message first.");
    if (message.length > MAX_MESSAGE) return fail(400, "That message is too long. Keep it under 2,000 characters.");
    await store.addMessage(id, { role: "user", content: message });
    history = [...history, { role: "user", content: message }];
  }

  const editing = site.html !== null;
  const action = !editing ? "build" : isRedesign(message) ? "redesign" : "edit";
  const writer = modelFor(action === "edit" ? "edit" : "generate");
  const fixer = modelFor("edit");

  // Charge before calling the model (demo mode is free); refund if it fails.
  let charged = 0;
  if (writer) {
    const spend = await spendCredits(owner, action);
    if (!spend.ok) {
      return fail(402, `You need ${spend.needed} credits for this and have ${spend.balance}.`);
    }
    charged = spend.charged;
  }

  const firstMessage = history.find((m) => m.role === "user")?.content;
  const playbook = await loadPlaybook(pickPlaybook(site.brief?.category, firstMessage, message));
  const currentPage = site.html ? stripCompiledCss(site.html) : null;

  let controller!: ReadableStreamDefaultController<string>;
  let open = true;
  const stream = new ReadableStream<string>({
    start(c) {
      controller = c;
    },
    cancel() {
      open = false;
    },
  });
  const send = (text: string) => {
    if (!open) return;
    try {
      controller.enqueue(text);
    } catch {
      open = false;
    }
  };

  let alternates: { name: string; idea: string }[] = [];
  const work = (async () => {
    let text = "";
    let result: FinalResult;
    try {
      if (!writer) {
        if (!editing) {
          send(record("PLANNING"));
          await new Promise((r) => setTimeout(r, 900));
          const demoPlan: PlanSummary = {
            name: "Demo direction",
            idea: "Demo mode shows a sample page. Add an API key to get real art direction.",
            world: "A sample",
            palette: ["#0f172a", "#f8fafc", "#f59e0b"],
            display: "Clash Display",
            alternates: [],
          };
          send(record("PLAN", JSON.stringify(demoPlan)));
        }
        text = editing
          ? "<reply>Demo mode can't change pages. Add ANTHROPIC_API_KEY to .env.local and ask again.</reply>"
          : demoOutput(message);
        for await (const piece of trickle(text)) send(piece);
      } else {
        const plan =
          action === "edit" ? null : await makePlan({ site, message, playbook, currentPage: editing ? currentPage : null, send });
        const direction = plan ? directionBrief(plan) : null;
        alternates = plan ? plan.directions.filter((_, i) => i !== plan.chosen).map((d) => ({ name: d.name, idea: d.idea })) : [];
        const prompt = editing
          ? editPrompt({
              brief: site.brief,
              page: currentPage!,
              history: history.slice(0, -1),
              message,
              playbook,
              redesign: action === "redesign",
              direction,
            })
          : createPrompt(message, site.language, playbook, direction);
        const system = await systemPrompt();
        console.info(`generate: ${action} with ${writer.id}, waiting for the first token`);
        let nextLog = 10_000;
        for (let attempt = 0; ; attempt++) {
          const result = await streamOnce({
            model: writer,
            system,
            prompt,
            maxOutputTokens: action === "edit" ? 8000 : 32000,
            limits: action === "edit" ? TIMEOUT.edit : TIMEOUT.page,
            onDelta: (delta, all) => {
              send(delta.replaceAll(RS, ""));
              if (all.length >= nextLog) {
                console.info(`generate: ${(all.length / 1000).toFixed(0)} KB written`);
                nextLog += 10_000;
              }
            },
          });
          text = result.text;
          const unfinished = action !== "edit" && pageUnfinished(text);
          if (result.stopped && !unfinished) {
            console.error(`generate: stopped: ${result.stopped} (${text.length} chars written)`);
            throw new TurnError(result.stopped);
          }
          if (!result.error || unfinished) {
            if (unfinished) {
              console.warn(
                `generate: page unfinished after ${text.length} chars (${result.stopped ?? `finish ${result.finish}`}); asking the AI to continue`,
              );
              text = await continuePage({ writer, system, text, send });
            }
            break;
          }
          const wait = text ? null : retryDelay(result.error, attempt);
          console.error(`generate: model error (attempt ${attempt + 1}): ${reason(result.error)}`);
          if (wait === null || attempt >= 2) throw new TurnError(reason(result.error));
          send(record("NOTICE", `The AI service is busy. Trying again in ${wait}s…`));
          await sleep(wait * 1000);
          send(record("NOTICE", ""));
        }
      }

      result = await finishTurn({ site, text, currentPage, message, charged, fixer, send });
      if (result.ok && alternates.length) result = { ...result, alternates };
      if (!result.ok && charged > 0) await refundCredits(owner, charged, `refund:${id}:${nanoid(8)}`);
    } catch (error) {
      const why = error instanceof TurnError ? error.message : reason(error);
      console.error("generate: failed:", why);
      if (charged > 0) await refundCredits(owner, charged, `refund:${id}:${nanoid(8)}`);
      result = {
        ok: false, html: null, versionId: null, reply: "", suggestions: [], repaired: [], issues: [], charged: 0,
        error: `${why} Your credits are back. Try again.`,
      };
    }
    send(record("DONE", JSON.stringify(result)));
    if (open) {
      try {
        controller.close();
      } catch {}
    }
  })();

  // Keep working (and saving) after the response ends.
  after(() => work);

  return new Response(stream.pipeThrough(new TextEncoderStream()), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}

/** A full page was started but never closed, so it was cut off somewhere. */
function pageUnfinished(text: string) {
  const parsed = parseOutput(text);
  return parsed.page !== null && !parsed.pageDone && !/<\/html>/i.test(parsed.page);
}

/** Drops any start of `next` that repeats the end of `text`. */
function stitch(text: string, next: string) {
  const cleaned = next.replace(/^\s*```[a-z]*\s*/i, "").replace(/^\s*<page>\s*/i, "");
  for (let n = Math.min(400, cleaned.length, text.length); n >= 12; n--) {
    if (text.endsWith(cleaned.slice(0, n))) return text + cleaned.slice(n);
  }
  return text + cleaned;
}

/**
 * The model ran out of room (or time) partway through the page. Ask it to
 * carry on from the exact character it stopped at, up to twice, streaming
 * the rest into the same preview.
 */
async function continuePage({
  writer,
  system,
  text,
  send,
}: {
  writer: NonNullable<ReturnType<typeof modelFor>>;
  system: string;
  text: string;
  send: (text: string) => void;
}) {
  let out = text;
  for (let round = 1; round <= 2 && pageUnfinished(out); round++) {
    send(record("NOTICE", "The page is long, so the AI is finishing the rest…"));
    const result = await streamOnce({
      model: writer,
      system,
      prompt: [
        "You were writing this response and it was cut off partway through the page. Everything written so far:",
        `<written>\n${out}\n</written>`,
        "Continue from the exact character where it stops. Do not repeat anything already written and do not start over. Write only the rest of the HTML, close every open element, end the document with </html>, then write </page> and the <suggestions> block.",
      ].join("\n\n"),
      maxOutputTokens: 24000,
      limits: TIMEOUT.page,
      onDelta: () => {},
    });
    if (result.error && !result.text) {
      console.error(`generate: continuation failed: ${reason(result.error)}`);
      break;
    }
    const before = out.length;
    out = stitch(out, result.text);
    send(out.slice(before).replaceAll(RS, ""));
    console.info(`generate: continuation ${round} added ${out.length - before} chars`);
  }
  send(record("NOTICE", ""));
  return out;
}

/** Art direction: three directions, one drawn. Never fatal: without a plan the builder still designs. */
async function makePlan({
  site,
  message,
  playbook,
  currentPage,
  send,
}: {
  site: Site;
  message: string;
  playbook: string;
  currentPage: string | null;
  send: (text: string) => void;
}): Promise<Plan | null> {
  const planner = modelFor("plan") ?? modelFor("generate");
  if (!planner) return null;
  send(record("PLANNING"));
  const lenses = newLenses();
  const started = Date.now();
  try {
    // Streamed with a short budget: if the planner is slow, use the complete
    // directions it managed to write instead of waiting.
    const result = await streamOnce({
      model: planner,
      system: await planSystemPrompt(),
      prompt: planPrompt({
        message,
        brief: site.brief,
        playbook,
        language: LANGUAGE[site.language] ?? LANGUAGE.en,
        currentPage,
        lenses,
      }),
      maxOutputTokens: 3500,
      limits: { first: 30_000, stall: 20_000, total: 50_000 },
      onDelta: () => {},
    });
    if (result.error) throw result.error;
    if (result.stopped) console.warn(`generate: planner ${result.stopped} Using what it wrote (${result.text.length} chars).`);
    const plan = parsePlan(result.text, lenses);
    if (!plan) {
      console.error(
        `generate: plan unreadable (${result.text.length} chars, finish ${result.finish ?? "cut off"}), building without one. Starts: ${JSON.stringify(result.text.slice(0, 160))}`,
      );
      return null;
    }
    const chosen = plan.directions[plan.chosen];
    console.info(
      `generate: planned in ${((Date.now() - started) / 1000).toFixed(0)}s via ${planner.id}: ` +
        plan.directions.map((d, i) => `${i === plan.chosen ? "*" : ""}${d.name} (${d.conventionality})`).join(", "),
    );
    const summary: PlanSummary = {
      name: chosen.name,
      idea: chosen.idea,
      world: chosen.world,
      palette: chosen.palette.map((p) => p.hex),
      display: chosen.type.display,
      alternates: plan.directions.filter((_, i) => i !== plan.chosen).map((d) => ({ name: d.name, idea: d.idea })),
    };
    send(record("PLAN", JSON.stringify(summary)));
    return plan;
  } catch (error) {
    console.error("generate: planning failed, building without a plan:", reason(error));
    return null;
  }
}

async function finishTurn({
  site,
  text,
  currentPage,
  message,
  charged,
  fixer,
  send,
}: {
  site: Site;
  text: string;
  currentPage: string | null;
  message: string;
  charged: number;
  fixer: ReturnType<typeof modelFor>;
  send: (text: string) => void;
}): Promise<FinalResult> {
  const store = sites();
  const parsed = parseOutput(text);
  const brief = normalizeBrief(safeJson(parsed.briefRaw), site.brief);
  const suggestions = normalizeSuggestions(parsed.suggestions);
  const reply = parsed.reply || "Done.";
  const base = (extra: Partial<FinalResult>): FinalResult => ({
    ok: true, html: site.html, versionId: null, reply, suggestions, repaired: [], issues: [], charged, ...extra,
  });

  // 1. The page: a full rewrite, or edits applied to the current page.
  let page: string | null = null;
  let failedEdits: string[] = [];
  if (parsed.page && parsed.pageDone) {
    page = parsed.page;
  } else if (parsed.page && !parsed.pageDone && /<\/html>/i.test(parsed.page)) {
    // The document is complete; only our closing </page> tag is missing.
    const end = parsed.page.toLowerCase().lastIndexOf("</html>") + "</html>".length;
    page = parsed.page.slice(0, end);
  } else if (parsed.page && !parsed.pageDone) {
    return base({ ok: false, error: "The page was cut off before it finished, even after asking the AI to continue. Your credits are back. Try again." });
  } else if (parsed.edits.length && currentPage) {
    const applied = applyEdits(currentPage, parsed.edits);
    page = applied.html;
    failedEdits = applied.failed.map(
      (e) => `This <find> text is not on the page, so that edit was skipped: "${e.find.trim().slice(0, 140)}". Copy the text exactly.`,
    );
  }

  if (!page) {
    if (!currentPage) return base({ ok: false, error: "No page came back. Your credits are back. Try again." });
    // A reply without changes, e.g. "that isn't possible yet".
    await store.addMessage(site.id, { role: "assistant", content: reply });
    return base({});
  }

  // 2. Check it; fix problems once with the fast model, free for the owner.
  send(record("STATUS", "Checking the page"));
  let checked = checkPage(page, brief);
  let problems = [...failedEdits, ...checked.issues];
  const repaired: string[] = [];
  if (problems.length && fixer) {
    send(record("STATUS", `Fixing ${problems.length === 1 ? "a small problem" : `${problems.length} small problems`}`));
    try {
      const fix = await generateText({
        model: fixer.model,
        instructions: { role: "system", content: await systemPrompt(), providerOptions: CACHE },
        prompt: repairPrompt({ page: checked.html, problems, brief }),
        maxOutputTokens: 6000,
        timeout: 60_000,
      });
      const fixed = parseOutput(fix.text);
      if (fixed.edits.length) {
        const applied = applyEdits(checked.html, fixed.edits);
        const again = checkPage(applied.html, brief);
        repaired.push(...problems.filter((p) => !again.issues.includes(p)));
        checked = again;
        problems = again.issues;
      }
    } catch (error) {
      console.error("generate: repair failed", error instanceof Error ? error.message : error);
    }
  }
  if (checked.removed.length) console.info("generate: removed", checked.removed);

  // 3. Compile Tailwind and save as a new version.
  send(record("STATUS", "Finishing"));
  console.info(`generate: checked, ${problems.length} problems left, ${repaired.length} fixed`);
  const html = await finalizeHtml(checked.html);
  const versionId = await store.saveDraft(site.id, html, brief, brief.name ?? brief.workingName, message.slice(0, 80));
  await store.addMessage(site.id, { role: "assistant", content: reply });

  return base({ html, versionId, repaired, issues: problems });
}
