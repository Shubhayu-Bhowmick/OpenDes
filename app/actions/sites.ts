"use server";

import { updateTag } from "next/cache";
import { publishNeedsPayment } from "@/lib/billing/credits";
import { publishDraft } from "@/lib/sites/publish";
import { ensureOwnerId, readOwnerId } from "@/lib/owner";
import { sites, type Language } from "@/lib/store/sites";

export type CreateResult = { ok: true; id: string } | { ok: false; error: string };

export async function createSite(message: string, language: Language): Promise<CreateResult> {
  const text = typeof message === "string" ? message.trim() : "";
  if (text.length < 3) return { ok: false, error: "Describe your business in a few words first." };
  if (text.length > 2000) return { ok: false, error: "Keep it under 2,000 characters." };
  const lang: Language = language === "hi" || language === "both" ? language : "en";

  try {
    const owner = await ensureOwnerId();
    const id = await sites().createSite(owner, text, lang);
    return { ok: true, id };
  } catch (error) {
    console.error("createSite failed", error instanceof Error ? error.message : error);
    return { ok: false, error: "Couldn't start your site. Try again in a minute." };
  }
}

export type PublishResult =
  | { ok: true; slug: string }
  | { ok: false; error: string; needsPayment?: boolean };

export async function publishSite(id: string): Promise<PublishResult> {
  const owner = await readOwnerId();
  const site = await sites().getSite(id);
  if (!site || !owner || site.ownerId !== owner) return { ok: false, error: "Site not found." };
  if (!site.spec) return { ok: false, error: "Build the site before publishing." };
  if (publishNeedsPayment() && !site.paidAt) {
    return { ok: false, error: "Publishing needs the one-time payment.", needsPayment: true };
  }
  const result = await publishDraft(id);
  if (result.ok) updateTag(`site:${result.slug}`);
  return result;
}
