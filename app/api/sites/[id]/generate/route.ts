import { createTextStreamResponse, Output, streamText, toTextStream } from "ai";
import { nanoid } from "nanoid";
import { refundCredits, spendCredits } from "@/lib/billing/credits";
import { demoGeneration, streamJson } from "@/lib/llm/demo";
import { modelFor } from "@/lib/llm/models";
import { loadPlaybook, pickPlaybook } from "@/lib/llm/playbooks";
import { createPrompt, editPrompt, systemPrompt } from "@/lib/llm/prompt";
import { readOwnerId } from "@/lib/owner";
import { normalizeBrief, normalizeSpec } from "@/lib/spec/normalize";
import { generationSchema } from "@/lib/spec/schema";
import { sites } from "@/lib/store/sites";

// A full site from Sonnet can take close to a minute.
export const maxDuration = 120;

const MAX_MESSAGE = 2000;

function fail(status: number, message: string) {
  return Response.json({ error: message }, { status });
}

/*
  POST { message: string } adds a chat message and streams the updated site
  as JSON text (consumed by useObject on the client).
  POST { resume: true } builds the first version from the message saved when
  the site was created.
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
    if (site.spec) return fail(409, "This site is already built.");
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

  const editing = site.spec !== null;
  const model = modelFor(editing ? "edit" : "generate");

  // Demo mode: no API key configured.
  if (!model) {
    const generation = editing
      ? {
          reply: "Demo mode can't make changes yet. Add ANTHROPIC_API_KEY to .env.local and ask again.",
          brief: site.brief,
          site: site.spec!,
          suggestions: [],
        }
      : demoGeneration(message, site.language);
    const brief = normalizeBrief(generation.brief, site.brief);
    const spec = normalizeSpec(generation.site, brief);
    await store.saveSpec(id, spec, brief);
    await store.addMessage(id, { role: "assistant", content: generation.reply });
    return createTextStreamResponse({
      stream: streamJson({ reply: generation.reply, brief, site: spec, suggestions: generation.suggestions }),
    });
  }

  // The playbook for this kind of business, from what we know so far.
  const firstMessage = history.find((m) => m.role === "user")?.content;
  const playbookId = pickPlaybook(site.brief?.category, firstMessage, message);
  const playbook = await loadPlaybook(playbookId);

  // Charge before calling the model; refund if it fails.
  const spend = await spendCredits(owner, editing ? "edit" : "build");
  if (!spend.ok) {
    return Response.json(
      { error: `You need ${spend.needed} credits for this and have ${spend.balance}.`, code: "no_credits" },
      { status: 402 },
    );
  }
  let refunded = false;
  const refund = async () => {
    if (refunded || !spend.ok) return;
    refunded = true;
    await refundCredits(owner, spend.charged, `refund:${id}:${nanoid(8)}`);
  };

  const result = streamText({
    model: model.model,
    instructions: {
      role: "system",
      content: await systemPrompt(),
      // Same prompt every time, so Anthropic serves it from cache after the first call.
      providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } },
    },
    prompt: editing
      ? editPrompt({ brief: site.brief, site: site.spec!, history: history.slice(0, -1), message, playbook })
      : createPrompt(message, site.language, playbook),
    output: Output.object({ schema: generationSchema }),
    maxOutputTokens: 8000,
    async onError({ error }) {
      console.error("generate: model error", error instanceof Error ? error.message : error);
      await refund();
    },
    async onEnd({ output, usage }) {
      if (!output) {
        console.error("generate: no valid output");
        await refund();
        return;
      }
      const brief = normalizeBrief(output.brief, site.brief);
      const spec = normalizeSpec(output.site, brief);
      await store.saveSpec(id, spec, brief);
      await store.addMessage(id, { role: "assistant", content: output.reply.trim() || "Done." });
      console.info("generate: saved", { site: id, model: model.id, editing, playbook: playbookId, usage });
    },
  });

  // Finish and save even if the browser disconnects mid-stream.
  void result.consumeStream();

  return createTextStreamResponse({ stream: toTextStream({ stream: result.stream }) });
}
