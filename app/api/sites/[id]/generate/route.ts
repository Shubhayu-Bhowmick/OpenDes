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

/** A short, readable reason for the terminal and the owner. */
function reason(error: unknown): string {
  const e = error as { message?: string; statusCode?: number; responseBody?: string; name?: string } | null;
  const body = e?.responseBody ? ` ${e.responseBody.slice(0, 300)}` : "";
  const text = `${e?.statusCode ? `HTTP ${e.statusCode}: ` : ""}${e?.message ?? String(error)}${body}`;
  if (/timeout|timed out|aborted/i.test(text)) return "The AI took too long to answer.";
  if (e?.statusCode === 401 || /api.key|authentication|x-api-key/i.test(text)) return "The AI key was rejected. Check ANTHROPIC_API_KEY in .env.local.";
  if (e?.statusCode === 404 || /not.found|model/i.test(text)) return `The AI model wasn't found. ${text.slice(0, 160)}`;
  if (e?.statusCode === 429 || /rate.limit|overloaded|credit balance/i.test(text)) return `The AI service is busy or out of credit. ${text.slice(0, 160)}`;
  return text.slice(0, 200);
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
        const started = Date.now();
        let streamError: unknown = null;
        const limits = action === "edit" ? TIMEOUT.edit : TIMEOUT.page;
        const abort = new AbortController();
        let stopped: string | null = null;
        const stopAfter = (ms: number, why: string) =>
          setTimeout(() => {
            stopped = why;
            abort.abort();
          }, ms);
        const total = stopAfter(limits.total, `The AI didn't finish within ${limits.total / 60_000 > 1 ? `${Math.round(limits.total / 60_000)} minutes` : "2 minutes"}.`);
        let idle = stopAfter(limits.first, `The AI didn't start answering within ${limits.first / 1000} seconds.`);
        console.info(`generate: ${action} with ${writer.id}, waiting for the first token`);
        const response = streamText({
          model: writer.model,
          abortSignal: abort.signal,
          onError: ({ error }) => {
            streamError = error;
          },
          instructions: { role: "system", content: await systemPrompt(), providerOptions: CACHE },
          prompt: editing
            ? editPrompt({
                brief: site.brief,
                page: currentPage!,
                history: history.slice(0, -1),
                message,
                playbook,
                redesign: action === "redesign",
                direction,
              })
            : createPrompt(message, site.language, playbook, direction),
          maxOutputTokens: action === "edit" ? 8000 : 24000,
        });
        let nextLog = 0;
        for await (const delta of response.textStream) {
          clearTimeout(idle);
          idle = stopAfter(limits.stall, `The AI stopped writing for ${limits.stall / 1000} seconds.`);
          if (!text) console.info(`generate: first token after ${((Date.now() - started) / 1000).toFixed(1)}s`);
          text += delta;
          send(delta.replaceAll(RS, ""));
          if (text.length >= nextLog) {
            if (nextLog) console.info(`generate: ${(text.length / 1000).toFixed(0)} KB after ${((Date.now() - started) / 1000).toFixed(0)}s`);
            nextLog += 10_000;
          }
        }
        clearTimeout(idle);
        clearTimeout(total);
        if (stopped) {
          console.error(`generate: stopped: ${stopped} (${text.length} chars written)`);
          throw new TurnError(stopped);
        }
        if (streamError) {
          console.error("generate: model error:", reason(streamError));
          throw new TurnError(reason(streamError));
        }
        const usage = await Promise.resolve(response.usage).catch(() => null);
        console.info(
          `generate: model done in ${((Date.now() - started) / 1000).toFixed(0)}s, ${text.length} chars, ${usage?.outputTokens ?? "?"} output tokens`,
        );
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
    const result = await generateText({
      model: planner.model,
      instructions: { role: "system", content: await planSystemPrompt(), providerOptions: CACHE },
      prompt: planPrompt({
        message,
        brief: site.brief,
        playbook,
        language: LANGUAGE[site.language] ?? LANGUAGE.en,
        currentPage,
        lenses,
      }),
      maxOutputTokens: 3000,
      timeout: 75_000,
    });
    const plan = parsePlan(result.text, lenses);
    if (!plan) {
      console.error("generate: plan unreadable, building without one");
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
  } else if (parsed.page && !parsed.pageDone) {
    return base({ ok: false, error: "The page was cut off before it finished. Your credits are back. Try again." });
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
