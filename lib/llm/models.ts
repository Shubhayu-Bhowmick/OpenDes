import "server-only";
import { anthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { createProviderRegistry, type LanguageModel } from "ai";
import type { SharedV4ProviderOptions as ProviderOptions } from "@ai-sdk/provider";

/*
  Role-based model choice. Code asks for a role ("plan", "generate",
  "edit"), never a model name, so swapping providers is configuration:
  OPENDES_MODEL_GENERATE="google:gemini-3.8-flash" and so on.

  Two modes:
  - Pro (OPENDES_BETA unset or 0): Claude via Anthropic, with OpenAI's GPT
    as the backup (or the only model, if there's no Anthropic key).
  - Beta (OPENDES_BETA=1): free to the owner, on Gemini Flash with
    OpenRouter's free models as the backup, with a daily limit per person.

  Each role has a chain: if the first model is busy, out of quota or gone,
  the next one with a key is tried (OPENDES_MODEL_FALLBACK, comma-separated).
*/

const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});
const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
  appName: "OpenDes",
  appUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://opendes.app",
});

// OpenRouter is called directly: through the registry it runs in a
// compatibility mode that garbles token counts and finish reasons.
const registry = createProviderRegistry({ anthropic, openai, google });

export type Role = "generate" | "edit" | "plan";

export function betaMode() {
  return process.env.OPENDES_BETA === "1";
}

const PRO: Record<Role, string> = {
  generate: "anthropic:claude-sonnet-5-5",
  edit: "anthropic:claude-haiku-5-5",
  // Art direction: short structured output. The fast model keeps planning
  // to a few seconds and uses a separate rate limit from the page writer.
  plan: "anthropic:claude-haiku-5-5",
};

// Gemini's current Flash model (ai.google.dev/gemini-api/docs/models,
// checked December 2026). openrouter/free picks whichever free model fits.
// OpenAI's current models (developers.openai.com/api/docs/models, checked
// December 2026): GPT-6.2 Sol for everyday work, GPT-6.1 Terra fast.
const PRO_FALLBACK: Record<Role, string[]> = {
  generate: ["openai:gpt-6.2-sol"],
  edit: ["openai:gpt-6.1-terra"],
  plan: ["openai:gpt-6.1-terra"],
};

const BETA: Record<Role, string> = {
  generate: "google:gemini-3.8-flash",
  edit: "google:gemini-3.8-flash",
  plan: "google:gemini-3.8-flash",
};
const BETA_FALLBACK = ["openrouter:openrouter/free"];

const KEY_FOR_PROVIDER: Record<string, string[]> = {
  anthropic: ["ANTHROPIC_API_KEY"],
  openai: ["OPENAI_API_KEY"],
  google: ["GEMINI_API_KEY", "GOOGLE_GENERATIVE_AI_API_KEY"],
  openrouter: ["OPENROUTER_API_KEY"],
};

function hasKey(modelId: string) {
  const provider = modelId.split(":")[0];
  return (KEY_FOR_PROVIDER[provider] ?? []).some((name) => Boolean(process.env[name]));
}

export function modelIdFor(role: Role): string {
  return process.env[`OPENDES_MODEL_${role.toUpperCase()}`]?.trim() || (betaMode() ? BETA : PRO)[role];
}

function chainIds(role: Role): string[] {
  const fallback =
    process.env.OPENDES_MODEL_FALLBACK?.split(",").map((s) => s.trim()).filter(Boolean) ??
    (betaMode() ? BETA_FALLBACK : PRO_FALLBACK[role]);
  return [...new Set([modelIdFor(role), ...fallback])];
}

export type ModelChoice = { id: string; model: LanguageModel };

const choice = (id: string): ModelChoice => ({
  id,
  model: id.startsWith("openrouter:")
    ? openrouter(id.slice("openrouter:".length))
    : registry.languageModel(id as `anthropic:${string}`),
});

/** Every model for a role that has a key, best first. Empty means demo mode. */
export function modelsFor(role: Role): ModelChoice[] {
  return chainIds(role).filter(hasKey).map(choice);
}

/** The first usable model for a role, or null (demo mode). */
export function modelFor(role: Role): ModelChoice | null {
  return modelsFor(role)[0] ?? null;
}

/**
 * Per-provider settings for a call. Gemini Flash "thinks" before answering
 * by default; low thinking keeps builds quick and leaves the output budget
 * for the page.
 */
export function providerOptionsFor(id: string): ProviderOptions | undefined {
  if (id.startsWith("google:")) return { google: { thinkingConfig: { thinkingLevel: "low" } } };
  // GPT models reason before answering too; low effort keeps a build to minutes.
  if (id.startsWith("openai:")) return { openai: { reasoningEffort: "low" } };
  return undefined;
}

/** A short public name for the model, for the builder's footnote. */
export function modelLabel(id: string) {
  const name = id.split(":").slice(1).join(":");
  if (name.startsWith("gemini-")) return `Gemini ${name.replace("gemini-", "").replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}`;
  if (name === "openrouter/free") return "a free OpenRouter model";
  if (name.startsWith("gpt-")) return `GPT ${name.replace("gpt-", "").replace(/-/g, " ").replace(/\b([a-z])/g, (c) => c.toUpperCase())}`;
  if (name.startsWith("claude-")) return `Claude ${name.replace("claude-", "").replace(/-(\d)-(\d)$/, " $1.$2").replace(/\b\w/g, (c) => c.toUpperCase())}`;
  return name;
}
