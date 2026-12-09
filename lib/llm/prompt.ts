import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { THEMES } from "@/lib/spec/themes";
import type { SiteSpec } from "@/lib/spec/schema";

/*
  The system prompt: role, the theme list, and every skills/*.md file.
  It is the same for every request, so the provider can cache it.
*/

const SKILL_FILES = [
  "rules/truth.md",
  "rules/structure.md",
  "copy/writing.md",
  "styles/choosing.md",
  "rules/editing.md",
];

let cached: Promise<string> | undefined;

async function loadSkills() {
  const root = path.join(process.cwd(), "skills");
  const parts = await Promise.all(
    SKILL_FILES.map(async (file) => {
      try {
        return await readFile(path.join(root, file), "utf8");
      } catch {
        console.warn(`skills: missing ${file}`);
        return "";
      }
    }),
  );
  return parts.filter(Boolean).join("\n\n");
}

function themeList() {
  return Object.values(THEMES)
    .map((t) => `- \`${t.id}\`: ${t.mood}`)
    .join("\n");
}

export function systemPrompt(): Promise<string> {
  cached ??= loadSkills().then(
    (skills) => `You are OpenDes, a website builder for small businesses in India.
You write a structured site description (JSON) that OpenDes renders with its own tested components. You never write HTML, CSS or code.

The owner talks to you in a chat. Each turn, return the full site and a short reply.

# Themes
Pick exactly one theme id:
${themeList()}

${skills}`,
  );
  return cached;
}

export function createPrompt(message: string, language: SiteSpec["language"]) {
  return `The owner wants a new website. Their message:

"""
${message}
"""

Site language chosen by the owner: ${language}.
Build the site.`;
}

export function editPrompt(
  site: SiteSpec,
  history: { role: "user" | "assistant"; content: string }[],
  message: string,
) {
  const recent = history
    .slice(-8)
    .map((m) => `${m.role === "user" ? "Owner" : "You"}: ${m.content}`)
    .join("\n");
  return `Current site:

${JSON.stringify(site)}

Recent conversation:
${recent || "(none)"}

The owner's new message:
"""
${message}
"""

Apply the change and return the complete updated site.`;
}
