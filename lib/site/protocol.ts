/*
  The format the model writes, parsed as it streams (shared by server and
  browser). Plain tagged text instead of JSON, because the page is a large
  HTML document and JSON-escaping it costs tokens and breaks easily.

    <reply>short message to the owner</reply>
    <brief>{ ...business brief JSON... }</brief>
    <page>
    <!doctype html> ... the complete page ...
    </page>
      or, for a change:
    <edits>
    <edit><find>exact text from the current page</find><replace>new text</replace></edit>
    ...
    </edits>
    <suggestions>["...", "..."]</suggestions>

  After the model, the server appends control records separated by \u001e:
    \u001eSTATUS <text>        a phase the builder can show ("Checking the page")
    \u001eDONE <json>          the final result (see FinalResult)
*/

export const RS = "\u001e";

export type Edit = { find: string; replace: string };

export type ParsedOutput = {
  reply: string;
  replyDone: boolean;
  briefRaw: string | null;
  /** The page as written so far (may be incomplete while streaming). */
  page: string | null;
  pageDone: boolean;
  edits: Edit[];
  editsStarted: boolean;
  suggestions: string[];
};

function between(text: string, open: string, close: string): { body: string; done: boolean } | null {
  const start = text.indexOf(open);
  if (start === -1) return null;
  const from = start + open.length;
  const end = close === "</page>" ? text.lastIndexOf(close) : text.indexOf(close, from);
  if (end === -1 || end < from) return { body: text.slice(from), done: false };
  return { body: text.slice(from, end), done: true };
}

export function parseOutput(text: string): ParsedOutput {
  const reply = between(text, "<reply>", "</reply>");
  const brief = between(text, "<brief>", "</brief>");
  const page = between(text, "<page>", "</page>");
  const editsBlock = between(text, "<edits>", "</edits>");
  const suggestions = between(text, "<suggestions>", "</suggestions>");

  const edits: Edit[] = [];
  if (editsBlock) {
    const re = /<edit>\s*<find>([\s\S]*?)<\/find>\s*<replace>([\s\S]*?)<\/replace>\s*<\/edit>/g;
    for (const match of editsBlock.body.matchAll(re)) edits.push({ find: match[1], replace: match[2] });
  }

  let list: string[] = [];
  if (suggestions?.done) {
    try {
      const parsed = JSON.parse(suggestions.body);
      if (Array.isArray(parsed)) list = parsed.filter((s) => typeof s === "string");
    } catch {}
  }

  return {
    reply: reply?.body.trim() ?? "",
    replyDone: Boolean(reply?.done),
    briefRaw: brief?.done ? brief.body.trim() : null,
    page: page ? page.body.replace(/^\s+/, "") : null,
    pageDone: Boolean(page?.done),
    edits,
    editsStarted: editsBlock !== null,
    suggestions: list,
  };
}

/** Splits the response into model text and the server's control records. */
export function splitStream(text: string): { model: string; status: string | null; done: string | null } {
  const parts = text.split(RS);
  let status: string | null = null;
  let done: string | null = null;
  for (const part of parts.slice(1)) {
    if (part.startsWith("STATUS ")) status = part.slice(7).trim();
    if (part.startsWith("DONE ")) done = part.slice(5);
  }
  return { model: parts[0], status, done };
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Applies find/replace edits. Tries an exact match first, then one that
 * ignores differences in whitespace. Returns the edits that matched nothing.
 */
export function applyEdits(html: string, edits: Edit[]): { html: string; failed: Edit[] } {
  let out = html;
  const failed: Edit[] = [];
  for (const edit of edits) {
    if (!edit.find.trim()) {
      failed.push(edit);
      continue;
    }
    const at = out.indexOf(edit.find);
    if (at !== -1) {
      out = out.slice(0, at) + edit.replace + out.slice(at + edit.find.length);
      continue;
    }
    const loose = new RegExp(escapeRe(edit.find.trim()).replace(/\s+/g, "\\s+"));
    const match = loose.exec(out);
    if (match) {
      out = out.slice(0, match.index) + edit.replace.trim() + out.slice(match.index + match[0].length);
    } else {
      failed.push(edit);
    }
  }
  return { html: out, failed };
}

/** What the server sends at the end of a turn. */
export type FinalResult = {
  ok: boolean;
  html: string | null;
  versionId: string | null;
  reply: string;
  suggestions: string[];
  /** Problems found and fixed automatically, for the builder to mention. */
  repaired: string[];
  /** Problems that are still there. */
  issues: string[];
  error?: string;
  charged: number;
};
