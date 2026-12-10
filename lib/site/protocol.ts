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

  Around the model's text the server adds control records, each wrapped in
  \u001e on both sides so they can come before, between or after it:
    \u001ePLANNING\u001e           art direction has started
    \u001ePLAN <json>\u001e        the chosen direction (see PlanSummary)
    \u001eSTATUS <text>\u001e      a phase the builder can show ("Checking the page")
    \u001eNOTICE <text>\u001e      a temporary note ("busy, trying again"); empty clears it
    \u001eDONE <json>\u001e        the final result (see FinalResult)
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

/** A control record, ready to send. */
export const record = (type: string, payload = "") => `${RS}${payload ? `${type} ${payload}` : type}${RS}`;

export type StreamParts = {
  model: string;
  planning: boolean;
  plan: string | null;
  status: string | null;
  /** A temporary note for the owner, e.g. "busy, trying again". Empty clears it. */
  notice: string | null;
  done: string | null;
};

/** Splits the response into the model's text and the server's control records. */
export function splitStream(text: string): StreamParts {
  const parts = text.split(RS);
  // Even parts are model text, odd parts are records. With an even number
  // of parts the last record is still arriving, so leave it out.
  const complete = parts.length % 2 === 1 ? parts : parts.slice(0, -1);
  let model = "";
  let planning = false;
  let plan: string | null = null;
  let status: string | null = null;
  let notice: string | null = null;
  let done: string | null = null;
  complete.forEach((part, i) => {
    if (i % 2 === 0) {
      model += part;
      return;
    }
    if (part === "PLANNING") planning = true;
    else if (part.startsWith("PLAN ")) plan = part.slice(5);
    else if (part.startsWith("STATUS ")) status = part.slice(7).trim();
    else if (part === "NOTICE" || part.startsWith("NOTICE ")) notice = part.slice(7).trim() || null;
    else if (part.startsWith("DONE ")) done = part.slice(5);
  });
  return { model, planning, plan, status, notice, done };
}

/** What the builder shows about the art direction. */
export type PlanSummary = {
  name: string;
  idea: string;
  world: string;
  palette: string[];
  display: string;
  alternates: { name: string; idea: string }[];
};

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
  /** Directions the designer considered but didn't build, to offer next. */
  alternates?: { name: string; idea: string }[];
};
