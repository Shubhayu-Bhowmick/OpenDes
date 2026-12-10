"use server";

import { betaMode } from "@/lib/llm/models";
import { NOT_OPEN_YET, canBuild } from "@/lib/auth/access";
import { currentUser } from "@/lib/auth/session";
import { betaDesignsUsedUp, betaLimits, usageStore } from "@/lib/store/usage";
import { updateTag } from "next/cache";
import { publishDraft } from "@/lib/sites/publish";
import { ensureOwnerId, readOwnerId } from "@/lib/owner";
import { sites, type Language } from "@/lib/store/sites";

export type CreateResult = { ok: true; id: string } | { ok: false; error: string; signIn?: true };

export async function createSite(message: string, language: Language): Promise<CreateResult> {
  const text = typeof message === "string" ? message.trim() : "";
  if (text.length < 3) return { ok: false, error: "Describe your business in a few words first." };
  if (text.length > 2000) return { ok: false, error: "Keep it under 2,000 characters." };
  const lang: Language = language === "hi" || language === "both" ? language : "en";

  try {
    const owner = await ensureOwnerId();
    if (!owner) return { ok: false, error: "Sign in with Google to build your site.", signIn: true };
    if (!canBuild(await currentUser())) return { ok: false, error: NOT_OPEN_YET };
    // In the free beta, say so before making a site that can't be designed today.
    if (betaMode()) {
      const limit = betaLimits().design;
      if ((await usageStore().used(owner)).design >= limit) return { ok: false, error: betaDesignsUsedUp(limit) };
    }
    const id = await sites().createSite(owner, text, lang);
    return { ok: true, id };
  } catch (error) {
    console.error("createSite failed", error instanceof Error ? error.message : error);
    return { ok: false, error: "Couldn't start your site. Try again in a minute." };
  }
}

export type PublishResult = { ok: true; slug: string } | { ok: false; error: string };

export async function publishSite(id: string): Promise<PublishResult> {
  const owner = await readOwnerId();
  const site = await sites().getSite(id);
  if (!site || !owner || site.ownerId !== owner) return { ok: false, error: "Site not found." };
  if (!site.html) return { ok: false, error: "Build the site before publishing." };
  // Publishing on an OpenDes address is free.
  const result = await publishDraft(id);
  if (result.ok) updateTag(`site:${result.slug}`);
  return result;
}

export type VersionRow = { id: string; note: string; createdAt: string };

async function ownedSite(id: string) {
  const owner = await readOwnerId();
  const site = await sites().getSite(id);
  return site && owner && site.ownerId === owner ? site : null;
}

export async function listVersions(id: string): Promise<VersionRow[]> {
  if (!(await ownedSite(id))) return [];
  return sites().listVersions(id);
}

export type RestoreResult = { ok: true; html: string; versionId: string } | { ok: false; error: string };

/** Makes an older version the current draft. The newer ones stay in history. */
export async function restoreVersion(id: string, versionId: string): Promise<RestoreResult> {
  if (!(await ownedSite(id))) return { ok: false, error: "Site not found." };
  const restored = await sites().restoreVersion(id, versionId);
  if (!restored) return { ok: false, error: "That version doesn't exist." };
  await sites().addMessage(id, { role: "assistant", content: "Restored an earlier version." });
  return { ok: true, ...restored };
}
