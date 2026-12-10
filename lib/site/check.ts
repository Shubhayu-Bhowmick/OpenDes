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

  walk(doc as unknown as Node, (node, parent) => {
    if (node.nodeName === "#text") {
      const value = (node as DefaultTreeAdapterMap["textNode"]).value;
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
      removed.push(`outside script ${attr(node, "src")}`);
      remove(node, parent);
      return;
    }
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

  return { html: serialize(doc), issues, removed };
}
