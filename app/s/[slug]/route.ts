import { cacheLife, cacheTag } from "next/cache";
import { sites } from "@/lib/store/sites";

/*
  A published site, served as the HTML the AI wrote (with compiled CSS).

  The Content-Security-Policy "sandbox" header runs the page in its own
  opaque origin: its scripts can't read this app's cookies, storage or
  call its APIs as the visitor, even though it's on the same domain.
  Before launch, also serve sites from a separate domain.
*/

const SANDBOX =
  "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms allow-top-navigation-by-user-activation";

async function getPublished(slug: string) {
  "use cache";
  cacheTag(`site:${slug}`);
  cacheLife("max");
  return sites().getPublishedHtml(slug);
}

const NOT_FOUND = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Site not found</title></head><body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#0a0b10;color:#f3f3f5"><main style="text-align:center;padding:24px"><h1 style="font-size:28px;margin:0 0 8px">This site isn't here</h1><p style="color:#a5a7b4;margin:0">It may not be published yet. <a href="/" style="color:#f3f3f5">Make your own with OpenDes</a>.</p></main></body></html>`;

export async function GET(_request: Request, context: RouteContext<"/s/[slug]">) {
  const { slug } = await context.params;
  const html = /^[a-z0-9-]{1,64}$/.test(slug) ? await getPublished(slug) : null;
  const headers = {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": SANDBOX,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };
  if (!html) return new Response(NOT_FOUND, { status: 404, headers: { ...headers, "Cache-Control": "no-store" } });
  return new Response(html, {
    headers: { ...headers, "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=86400" },
  });
}
