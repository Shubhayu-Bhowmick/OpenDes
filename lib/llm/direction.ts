import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Brief } from "@/lib/spec/schema";

/*
  Art direction before code.

  Left alone, a model samples the most common page for a category: the
  same layout, fonts and colours for every sweet shop. So a build first
  asks for three complete directions, each with an honest
  "conventionality" score, then we draw one with a bias towards the bolder
  ones (verbalized sampling). Two random "lenses" per run push the three
  directions into different corners of the business's world, so two
  dentists in the same city don't get the same site.
*/

export type Direction = {
  name: string;
  world: string;
  idea: string;
  palette: { hex: string; role: string }[];
  type: { display: string; text: string; move: string };
  composition: string;
  motion: string;
  texture: string;
  conventionality: number;
};

export type Plan = { read: string; rut: string; directions: Direction[]; chosen: number; lenses: string[] };

// Places to look for material. Two are drawn at random for each plan.
const LENSES = [
  "printed things the customer keeps: tickets, receipts, cards, labels, certificates",
  "the shop's own signage, boards and hand-painted lettering",
  "packaging, wrappers and carry bags of the trade",
  "the tools and instruments of the craft, drawn as technical illustration",
  "the street and city around the business: its typography, colours and materials",
  "the decade the business was founded in, and its graphic style",
  "a magazine or newspaper format: cover, index, classifieds, editorial spread",
  "maps, routes and wayfinding signs",
  "scientific or botanical plates, specimen labels, anatomical drawings",
  "a game, toy or sticker sheet",
  "a museum or gallery: labels, plinths, catalogues",
  "a calendar, timetable or schedule board",
  "textiles and patterns from the region",
  "festival posters and celebration graphics of the region",
  "hand-painted Indian film posters and cinema-hall signage",
  "Indian truck art and its lettering",
  "matchbox labels and old Indian packaging art",
  "Swiss International Style posters: grid, flush-left type, one bold colour",
  "risograph zines: limited inks, overprint, grain",
  "a blueprint or architectural drawing",
  "an instrument panel or mission-control HUD",
  "a menu board or rate card",
  "the material of the product itself, close up: its colour, texture and shine",
  "a ritual the customer goes through with this business, step by step",
  "the business as a single physical object you could hold",
  "brutalist web pages: raw type, hard edges, system honesty",
  "editorial luxury: wide margins, high-contrast serif, restraint",
  "a children's picture book or educational chart",
];

function pickLenses(count: number) {
  const pool = [...LENSES];
  const picked: string[] = [];
  while (picked.length < count && pool.length) picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return picked;
}

let skill: Promise<string> | undefined;

/** The planner's system prompt: the direction skill plus the font list. Cached by the provider. */
export function planSystemPrompt(): Promise<string> {
  skill ??= Promise.all(
    ["design/direction.md", "design/fonts.md"].map((f) =>
      readFile(path.join(process.cwd(), "skills", f), "utf8").catch(() => ""),
    ),
  ).then((parts) => parts.join("\n\n"));
  return skill;
}

export function planPrompt({
  message,
  brief,
  playbook,
  language,
  currentPage,
  lenses,
}: {
  message: string;
  brief: Brief | null;
  playbook: string;
  language: string;
  currentPage: string | null;
  lenses: string[];
}) {
  return [
    "The owner's words:",
    `<owner_message>\n${message.replaceAll("</owner_message>", "")}\n</owner_message>`,
    brief ? `What we know about the business:\n<brief>\n${JSON.stringify(brief)}\n</brief>` : "",
    `Site language: ${language}.`,
    playbook ? `<playbook>\n${playbook}\n</playbook>` : "",
    currentPage
      ? `This is a redesign. The current page starts like this; none of your directions may resemble it:\n<current_page_start>\n${currentPage.slice(0, 2500)}\n</current_page_start>`
      : "",
    `Lenses for this run (look here as well as anywhere else in the business's world): 1) ${lenses[0]}; 2) ${lenses[1]}.`,
    "Write the three directions now.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function cleanDirection(raw: unknown): Direction | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const type = (r.type ?? {}) as Record<string, unknown>;
  const palette = Array.isArray(r.palette)
    ? r.palette
        .map((p) => (p && typeof p === "object" ? (p as Record<string, unknown>) : {}))
        .filter((p) => typeof p.hex === "string" && /^#[0-9a-f]{3,8}$/i.test(p.hex))
        .slice(0, 7)
        .map((p) => ({ hex: String(p.hex), role: str(p.role, 30) || "colour" }))
    : [];
  const name = str(r.name, 60);
  const idea = str(r.idea, 400);
  if (!name || !idea) return null;
  const c = Number(r.conventionality);
  return {
    name,
    world: str(r.world, 400),
    idea,
    palette,
    type: { display: str(type.display, 80), text: str(type.text, 80), move: str(type.move, 300) },
    composition: str(r.composition, 900),
    motion: str(r.motion, 500),
    texture: str(r.texture, 400),
    conventionality: Number.isFinite(c) ? Math.min(1, Math.max(0, c)) : 0.5,
  };
}

/**
 * Draws one direction, favouring less conventional ones:
 * p ∝ exp(-conventionality / temperature). At 0.3, scores of 0.8 / 0.45 /
 * 0.2 are picked about 10% / 30% / 60% of the time.
 */
export function sampleDirection(directions: Direction[], temperature = 0.3, random = Math.random) {
  const weights = directions.map((d) => Math.exp(-d.conventionality / temperature));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = random() * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return directions.length - 1;
}

export function parsePlan(text: string, lenses: string[], random = Math.random): Plan | null {
  const body = text.match(/<directions>([\s\S]*?)(?:<\/directions>|$)/)?.[1] ?? text;
  const json = body.slice(body.indexOf("{"), body.lastIndexOf("}") + 1);
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    raw = salvage(body);
  }
  const r = (raw ?? {}) as Record<string, unknown>;
  const directions = (Array.isArray(r.directions) ? r.directions : []).map(cleanDirection).filter((d): d is Direction => d !== null);
  if (!directions.length) return null;
  return {
    read: str(r.read, 300),
    rut: str(r.rut, 400),
    directions: directions.slice(0, 3),
    chosen: sampleDirection(directions.slice(0, 3), 0.3, random),
    lenses,
  };
}

/**
 * When the answer was cut off or is slightly broken, recover the directions
 * that are complete: scan for balanced {...} objects inside the
 * "directions" array, respecting strings, and keep those that parse.
 */
function salvage(body: string): unknown {
  const read = body.match(/"read"\s*:\s*"((?:[^"\\]|\\.)*)"/)?.[1] ?? "";
  const rut = body.match(/"rut"\s*:\s*"((?:[^"\\]|\\.)*)"/)?.[1] ?? "";
  const at = body.indexOf("[", body.indexOf('"directions"'));
  const directions: unknown[] = [];
  if (at !== -1) {
    let depth = 0;
    let start = -1;
    let inString = false;
    for (let i = at + 1; i < body.length; i++) {
      const ch = body[i];
      if (inString) {
        if (ch === "\\") i++;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === "{") {
        if (depth === 0) start = i;
        depth++;
      } else if (ch === "}") {
        depth--;
        if (depth === 0 && start !== -1) {
          try {
            directions.push(JSON.parse(body.slice(start, i + 1)));
          } catch {
            // skip a broken one
          }
          start = -1;
        }
      } else if (ch === "]" && depth === 0) break;
    }
  }
  return { read, rut, directions };
}

export function newLenses() {
  return pickLenses(2);
}

/** The chosen direction, as the builder sees it. */
export function directionBrief(plan: Plan) {
  const d = plan.directions[plan.chosen];
  return [
    `Reading: ${plan.read}`,
    `The rut to stay out of: ${plan.rut}`,
    `Direction: ${d.name}`,
    `World: ${d.world}`,
    `Signature idea (make this unforgettable): ${d.idea}`,
    `Palette: ${d.palette.map((p) => `${p.hex} ${p.role}`).join(", ")}`,
    `Type: display ${d.type.display}; text ${d.type.text}. ${d.type.move}`,
    `Composition: ${d.composition}`,
    `Motion: ${d.motion}`,
    `Texture and illustration: ${d.texture}`,
  ].join("\n");
}
