import "server-only";
import { anthropic } from "@ai-sdk/anthropic";
import { openai } from "@ai-sdk/openai";
import { createProviderRegistry, type LanguageModel } from "ai";

/*
  Role-based model choice. Code asks for a role ("generate", "edit"), never a
  model name, so swapping providers (or adding OpenRouter later) is a config
  change: set OPENDES_MODEL_GENERATE="openai:<model-id>" and so on.
*/

const registry = createProviderRegistry({ anthropic, openai });

export type Role = "generate" | "edit" | "plan";

const DEFAULTS: Record<Role, string> = {
  generate: "anthropic:claude-sonnet-5-5",
  edit: "anthropic:claude-haiku-5-5",
  // Art direction: short structured output. The fast model keeps planning
  // to a few seconds and uses a separate rate limit from the page writer.
  // For richer directions: OPENDES_MODEL_PLAN=anthropic:claude-sonnet-5-5
  plan: "anthropic:claude-haiku-5-5",
};

const KEY_FOR_PROVIDER: Record<string, string> = {
  anthropic: "ANTHROPIC_API_KEY",
  openai: "OPENAI_API_KEY",
};

export function modelIdFor(role: Role): string {
  return process.env[`OPENDES_MODEL_${role.toUpperCase()}`]?.trim() || DEFAULTS[role];
}

function hasKey(modelId: string) {
  const provider = modelId.split(":")[0];
  const envName = KEY_FOR_PROVIDER[provider];
  return Boolean(envName && process.env[envName]);
}

/**
 * The model for a role, or null when no API key is configured for it.
 * Null means the builder runs in demo mode.
 */
export function modelFor(role: Role): { id: string; model: LanguageModel } | null {
  const id = modelIdFor(role);
  if (!hasKey(id)) return null;
  return { id, model: registry.languageModel(id as `anthropic:${string}`) };
}
