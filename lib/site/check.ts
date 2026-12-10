import "server-only";
import { parse, serialize, type DefaultTreeAdapterMap } from "parse5";
import type { Brief } from "@/lib/spec/schema";

/*
  The deterministic gate. Plain code, no model:
  1. Sanitises: removes outside scripts, iframes, embeds, <base>, meta
     refresh and javascript: links. (Published pages also run in a CSP
     sandbox; this is a second layer.)
  2. Finds problems the model should fix: missing basics, placeholder text,
     phone numbers the owner never gave, outside images, missing call or
     WhatsApp links. These go back to the model once as a repair request.
*/

type Node = DefaultTreeAdapterMap["node"];
type Element = DefaultTreeAdapterMap["element"];
type ParentNode = DefaultTreeAdapterMap["parentNode"];

const MAX_BYTES = 200_000;

// The only outside files a page may load (see skills/design/build.md).
const ALLOWED_SCRIPTS = new Set([
  "https://cdn.jsdelivr.net/npm/motion@15.0.2/dist/motion.js",
  "https://cdn.jsdelivr.net/npm/lenis@1.3.30/dist/lenis.min.js",
  "https://cdn.jsdelivr.net/npm/iconify-icon@3.0.5/dist/iconify-icon.min.js",
]);
const ALLOWED_STYLESHEET = /^https:\/\/(fonts\.googleapis\.com\/css2?\?|api\.fontshare\.com\/v2\/css\?|cdn\.jsdelivr\.net\/npm\/lenis@1\.3\.30\/dist\/lenis\.css$)/;
const FONT_SOURCE = /fonts\.googleapis\.com|api\.fontshare\.com/;
const GENERIC_FONTS = /\b(Inter|Roboto|Arial|Helvetica|Open Sans|Lato|Poppins|Montserrat)\b/;
const REMOVE_TAGS = new Set(["iframe", "object", "embed", "base", "frame", "frameset", "applet"]);
const PLACEHOLDER = /lorem ipsum|\[(?:your|business|insert|add|company|name|phone)[^\]]{0,30}\]|\bX{4,}\b|placeholder text|example\.com/i;

const isElement = (n: Node): n is Element => "tagName" in n;
const attr = (el: Element, name: string) => el.attrs.find((a) => a.name === name)?.value;

function walk(node: Node, visit: (n: Node, parent: ParentNode | null) => void, parent: ParentNode | null = null) {
  visit(node, parent);
  const children = "childNodes" in node ? [...node.childNodes] : [];
  for (const child of children) walk(child, visit, node as ParentNode);
  if (isElement(node) && node.tagName === "template" && "content" in node) {
    walk((node as unknown as { content: Node }).content, visit, null);
  }
}

function remove(node: Node, parent: ParentNode | null) {
  if (!parent) return;
  const i = parent.childNodes.indexOf(node as never);
  if (i !== -1) parent.childNodes.splice(i, 1);
}

const lastTen = (digits: string) => digits.replace(/\D/g, "").slice(-10);

export type CheckResult = { html: string; issues: string[]; removed: string[] };

export function checkPage(html: string, brief: Brief | null): CheckResult {
  const issues: string[] = [];
  const removed: string[] = [];
  if (html.length > MAX_BYTES) issues.push(`The page is ${Math.round(html.length / 1000)} KB; keep it under 150 KB.`);

  const doc = parse(html);
  let hasTitle = false;
  let hasViewport = false;
  let hasH1 = false;
  let hasContactLink = false;
  const text: string[] = [];
  const phonesUsed = new Set<string>();
  const outsideImages = new Set<string>();
  const fontLinks: string[] = [];
  const classes: { tag: string; cls: string; el: Element }[] = [];
  let styleText = "";

  walk(doc as unknown as Node, (node, parent) => {
    if (node.nodeName === "#text") {
      const value = (node as DefaultTreeAdapterMap["textNode"]).value;
      if (parent && isElement(parent as Node) && (parent as Element).tagName === "style") styleText += value;
      if (parent && isElement(parent as Node) && ["script", "style"].includes((parent as Element).tagName)) return;
      text.push(value);
      return;
    }
    if (!isElement(node)) return;
    const tag = node.tagName;

    if (REMOVE_TAGS.has(tag)) {
      removed.push(`<${tag}>`);
      remove(node, parent);
      return;
    }
    if (tag === "script" && attr(node, "src")) {
      const src = (attr(node, "src") ?? "").trim();
      if (!ALLOWED_SCRIPTS.has(src)) {
        removed.push(`outside script ${src}`);
        issues.push(`The script ${src.slice(0, 80)} isn't allowed and was removed. Use only the scripts listed in the build rules, or plain inline JavaScript.`);
        remove(node, parent);
        return;
      }
    }
    if (tag === "link" && /stylesheet/i.test(attr(node, "rel") ?? "")) {
      const href = (attr(node, "href") ?? "").trim();
      if (!ALLOWED_STYLESHEET.test(href)) {
        removed.push(`outside stylesheet ${href}`);
        remove(node, parent);
        return;
      }
      if (FONT_SOURCE.test(href)) {
        fontLinks.push(decodeURIComponent(href));
      }
    }
    const cls = attr(node, "class");
    if (cls) classes.push({ tag, cls, el: node });
    if (tag === "meta" && /refresh/i.test(attr(node, "http-equiv") ?? "")) {
      removed.push("meta refresh");
      remove(node, parent);
      return;
    }
    for (const a of node.attrs) {
      if (["href", "src", "action", "formaction"].includes(a.name) && /^\s*javascript:/i.test(a.value)) {
        removed.push("javascript: link");
        a.value = "#";
      }
    }

    if (tag === "title" && node.childNodes.some((c) => c.nodeName === "#text" && (c as DefaultTreeAdapterMap["textNode"]).value.trim())) hasTitle = true;
    if (tag === "meta" && attr(node, "name") === "viewport") hasViewport = true;
    if (tag === "h1") hasH1 = true;

    const href = attr(node, "href") ?? "";
    if (/^tel:/i.test(href)) {
      hasContactLink = true;
      phonesUsed.add(lastTen(href));
    }
    const wa = href.match(/wa\.me\/(\d+)|api\.whatsapp\.com\/send\?phone=(\d+)/i);
    if (wa) {
      hasContactLink = true;
      phonesUsed.add(lastTen(wa[1] ?? wa[2]));
    }
    if (tag === "img") {
      const src = attr(node, "src") ?? "";
      if (/^https?:\/\//i.test(src)) outsideImages.add(src.slice(0, 80));
    }
  });

  if (!hasTitle) issues.push("Add a <title> with the business name and city.");
  if (!hasViewport) issues.push('Add <meta name="viewport" content="width=device-width, initial-scale=1">.');
  if (!hasH1) issues.push("Add one <h1> with the main headline.");

  const visible = text.join(" ").replace(/\s+/g, " ");
  const placeholder = visible.match(PLACEHOLDER);
  if (placeholder) issues.push(`Replace placeholder text "${placeholder[0]}" with real content, or remove it.`);

  // Phone numbers: only the owner's own.
  const known = new Set(
    [brief?.contact.phone, brief?.contact.whatsapp].filter((p): p is string => Boolean(p)).map(lastTen),
  );
  for (const match of visible.matchAll(/(?:\+?\d[\d\s-]{8,}\d)/g)) {
    const digits = match[0].replace(/\D/g, "");
    if (digits.length >= 10 && digits.length <= 13) phonesUsed.add(lastTen(digits));
  }
  for (const phone of phonesUsed) {
    if (phone.length === 10 && !known.has(phone)) {
      issues.push(`Remove the phone number ending ${phone.slice(-4)}: the owner never gave it. Link buttons to the contact section instead.`);
    }
  }
  if (known.size > 0 && !hasContactLink) {
    issues.push("The owner gave a phone number, but there is no tap-to-call (tel:) or WhatsApp (https://wa.me/) link. Add them.");
  }
  if (outsideImages.size > 0) {
    issues.push(`Don't load images from other sites (${[...outsideImages][0]}). Draw with inline SVG, CSS gradients or shapes instead.`);
  }

  issues.push(...designIssues({ fontLinks, classes, styleText, visible, brief }));

  return { html: serialize(doc), issues, removed };
}


/*
  The tells of a generated site (see skills/design/craft.md), found by
  plain code. Each comes with the fix, for the one free repair pass. The
  owner's own wishes (brief.style) switch the matching check off.
*/
function designIssues({
  fontLinks,
  classes,
  styleText,
  visible,
  brief,
}: {
  fontLinks: string[];
  classes: { tag: string; cls: string; el: Element }[];
  styleText: string;
  visible: string;
  brief: Brief | null;
}): string[] {
  const issues: string[] = [];
  const wishes = (brief?.style ?? []).join(" ").toLowerCase();
  const allClasses = classes.map((c) => c.cls).join(" ");

  if (fontLinks.length === 0) {
    issues.push("No display font is loaded, so the page falls back to the system font. Load the direction's fonts from Google Fonts or Fontshare and use them.");
  } else if (fontLinks.every((href) => GENERIC_FONTS.test(href)) && !GENERIC_FONTS.test(wishes)) {
    issues.push("The only fonts loaded are generic (Inter, Roboto, Poppins and the like). Use a display face with character from the allowed fonts.");
  }

  if (/\bbg-clip-text\b/.test(allClasses) && /\btext-transparent\b/.test(allClasses) && !/gradient/.test(wishes)) {
    issues.push("Remove the gradient text (bg-clip-text with text-transparent). Give emphasis with size or weight in a solid colour from the palette.");
  }
  if (/\b(?:from|via|to)-(?:purple|violet|indigo|fuchsia)-\d/.test(allClasses) && !/purple|violet|indigo/.test(wishes)) {
    issues.push("Replace the purple or indigo gradient with colours from the site's own palette.");
  }

  // Eyebrows: a small tracked-out uppercase label right before a heading.
  let eyebrows = 0;
  for (const { el, cls } of classes) {
    if (!/\buppercase\b/.test(cls) || !/\btracking-(?:wide|wider|widest|\[)/.test(cls) || !/\btext-(?:xs|sm|\[1[0-4]px\])/.test(cls)) continue;
    const parent = el.parentNode as ParentNode | null;
    if (!parent) continue;
    const siblings = parent.childNodes.filter(isElement);
    const next = siblings[siblings.indexOf(el) + 1];
    if (next && /^h[1-3]$/.test(next.tagName)) eyebrows++;
  }
  if (eyebrows >= 2) {
    issues.push(`Remove the small uppercase labels above ${eyebrows} headings (eyebrows). Let each heading carry its section.`);
  }

  const sideBars = (allClasses.match(/\bborder-l-(?:2|4|8|\[\d+px\])\b/g) ?? []).length;
  if (sideBars >= 2) {
    issues.push("Remove the coloured bars down the left side of cards (border-l-*). Use a full border, a tint, or nothing.");
  }

  const emoji = visible.match(/\p{Extended_Pictographic}/gu) ?? [];
  if (emoji.length >= 2 && !/emoji/.test(wishes)) {
    issues.push("Replace the emoji used as icons with <iconify-icon> icons from one set, or inline SVG.");
  }

  const hidden = classes.filter((c) => /(?:^|\s)opacity-0(?:\s|$)/.test(c.cls)).length;
  if (hidden >= 3) {
    issues.push("Several elements start with opacity-0 and depend on a script to appear. Make content visible in the markup and set animation start states from the script (or use CSS keyframes) so a slow script never leaves blank space.");
  }

  if (/@apply|@theme|@tailwind/.test(styleText)) {
    issues.push("The <style> uses Tailwind directives (@apply, @theme or @tailwind), which don't work here. Write plain CSS or use classes.");
  }

  return issues;
}
