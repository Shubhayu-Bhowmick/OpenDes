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
  compilerPromise ??= compile(`@import "tailwindcss";`, { base: process.cwd(), onDependency() {} });
  return compilerPromise;
}

const TAILWIND_SCRIPT = /<script[^>]*(?:tailwindcss|@tailwindcss\/browser)[^>]*>\s*<\/script>/gi;
const OUR_STYLE = /<style data-opendes="tailwind">[\s\S]*?<\/style>/g;

export async function compileTailwind(html: string): Promise<string> {
  const candidates = new Scanner({}).scanFiles([{ content: html, extension: "html" }]);
  const css = (await compiler()).build(candidates);
  return optimize(css, { minify: true }).code;
}

export async function finalizeHtml(html: string): Promise<string> {
  let page = html.replace(TAILWIND_SCRIPT, "").replace(OUR_STYLE, "");
  const css = await compileTailwind(page);
  const style = `<style data-opendes="tailwind">${css}</style>`;
  if (/<\/head>/i.test(page)) page = page.replace(/<\/head>/i, `${style}\n</head>`);
  else page = `${style}\n${page}`;
  return page;
}

/** For editing: the page without our compiled CSS, as the model wrote it. */
export function stripCompiledCss(html: string): string {
  return html.replace(OUR_STYLE, "");
}
