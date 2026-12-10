import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

/*
  Picks the playbook (skills/playbooks/*.md) for this kind of business with
  plain keyword matching: free, instant, and good enough for a first pick.
  The playbook goes in the request, not the system prompt, so the system
  prompt stays identical and cacheable.
*/

const PLAYBOOKS: { id: string; match: RegExp }[] = [
  { id: "food", match: /sweet|mithai|mysore pak|halwai|bakery|bakes|cake|restaurant|caf[eé]|dhaba|caterer|catering|tiffin|food|kitchen|namkeen|biryani|juice|tea|chai/i },
  { id: "professional", match: /\bca\b|chartered|account|tax|gst|lawyer|legal|advocate|consult|insurance|real estate|property|broker|architect/i },
  { id: "education", match: /class|coaching|tuition|school|academy|course|teacher|institute|music|dance|training|tutor/i },
  { id: "health", match: /clinic|doctor|dental|dentist|physio|hospital|\blab\b|diagnostic|pharmacy|chemist|vet|health|ayurved/i },
  { id: "beauty", match: /salon|beauty|parlou?r|boutique|tailor|makeup|bridal|spa|nail|mehendi|florist/i },
  { id: "retail", match: /shop|store|mobile|repair|electronic|hardware|kirana|mart|furniture|optical|stationery/i },
  { id: "startup", match: /startup|saas|app\b|agency|studio|freelanc|creator|gym|fitness|software|tech/i },
];

export function pickPlaybook(...texts: (string | undefined)[]): string {
  const haystack = texts.filter(Boolean).join(" \n ");
  return PLAYBOOKS.find((p) => p.match.test(haystack))?.id ?? "general";
}

const cache = new Map<string, Promise<string>>();

export function loadPlaybook(id: string): Promise<string> {
  let text = cache.get(id);
  if (!text) {
    const file = path.join(process.cwd(), "skills", "playbooks", `${/^[a-z]+$/.test(id) ? id : "general"}.md`);
    text = readFile(file, "utf8").catch(() => "");
    cache.set(id, text);
  }
  return text;
}
