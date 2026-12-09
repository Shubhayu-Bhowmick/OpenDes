"use server";

import { updateTag } from "next/cache";
import { nanoid } from "nanoid";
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

function slugify(name: string) {
  const base = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return base.length >= 3 ? base : `site-${base || nanoid(4).toLowerCase()}`;
}

export type PublishResult = { ok: true; slug: string } | { ok: false; error: string };

export async function publishSite(id: string): Promise<PublishResult> {
  const owner = await readOwnerId();
  const store = sites();
  const site = await store.getSite(id);
  if (!site || !owner || site.ownerId !== owner) return { ok: false, error: "Site not found." };
  if (!site.spec) return { ok: false, error: "Build the site before publishing." };

  // Keep the address once a site has one; otherwise pick a free one.
  let slug = site.slug ?? slugify(site.spec.name);
  if (!site.slug) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const holder = await store.slugOwner(slug);
      if (!holder || holder === id) break;
      slug = `${slugify(site.spec.name).slice(0, 34)}-${nanoid(5).toLowerCase().replace(/[^a-z0-9]/g, "x")}`;
    }
  }

  await store.publish(id, slug);
  updateTag(`site:${slug}`);
  return { ok: true, slug };
}
