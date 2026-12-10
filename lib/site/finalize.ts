import "server-only";
import { compile, optimize } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";

/*
  Turns the model's page into the file we store and serve:
  - removes any Tailwind CDN script the model added (we never ship it),
  - compiles only the Tailwind classes the page uses into minified CSS,
  - puts that CSS in a <style> tag in <head>.
  Published pages then load no CSS framework at all: fast on slow data.
*/

let compilerPromise: ReturnType<typeof compile> | undefined;

function compiler() {
  compilerPromise ??= compile(`@import "tailwindcss";`, { base: process.cwd(), onDependency() {} }).catch((e) => {
    compilerPromise = undefined; // try again next time instead of keeping the failure
    throw e;
  });
  return compilerPromise;
}

/*
  Only if compiling fails: the page loads Tailwind in the browser instead,
  so a finished page is never lost. The next change compiles it properly
  (this script is removed before every compile). Same version as ours.
*/
const FALLBACK_SCRIPT = `<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.3.3"></script>`;

const TAILWIND_SCRIPT = /<script[^>]*(?:tailwindcss|@tailwindcss\/browser)[^>]*>\s*<\/script>/gi;
const OUR_STYLE = /<style data-opendes="tailwind">[\s\S]*?<\/style>/g;

export async function compileTailwind(html: string): Promise<string> {
  const candidates = new Scanner({}).scanFiles([{ content: html, extension: "html" }]);
  const css = (await compiler()).build(candidates);
  return optimize(css, { minify: true }).code;
}

export async function finalizeHtml(html: string): Promise<string> {
  let page = html.replace(TAILWIND_SCRIPT, "").replace(OUR_STYLE, "");
  let style: string;
  try {
    style = `<style data-opendes="tailwind">${await compileTailwind(page)}</style>`;
  } catch (error) {
    console.error("finalize: Tailwind compile failed, using the browser build:", error instanceof Error ? error.message : error);
    style = FALLBACK_SCRIPT;
  }
  if (/<\/head>/i.test(page)) page = page.replace(/<\/head>/i, `${style}\n</head>`);
  else page = `${style}\n${page}`;
  return page;
}

/** For editing: the page without our compiled CSS, as the model wrote it. */
export function stripCompiledCss(html: string): string {
  return html.replace(OUR_STYLE, "");
}
