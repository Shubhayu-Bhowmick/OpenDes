import "server-only";
import { nanoid } from "nanoid";
import { sites } from "@/lib/store/sites";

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

/**
 * Copies the draft to the live site and returns its address.
 * Keeps the address once a site has one. The caller refreshes the cache.
 */
export async function publishDraft(siteId: string): Promise<{ ok: true; slug: string } | { ok: false; error: string }> {
  const store = sites();
  const site = await store.getSite(siteId);
  if (!site) return { ok: false, error: "Site not found." };
  if (!site.html) return { ok: false, error: "Build the site before publishing." };

  let slug = site.slug ?? slugify(site.name || "site");
  if (!site.slug) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const holder = await store.slugOwner(slug);
      if (!holder || holder === siteId) break;
      slug = `${slugify(site.name || "site").slice(0, 34)}-${nanoid(5).toLowerCase().replace(/[^a-z0-9]/g, "x")}`;
    }
  }
  await store.publish(siteId, slug);
  return { ok: true, slug };
}
