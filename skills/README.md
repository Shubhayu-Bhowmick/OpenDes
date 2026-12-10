# Skills

Design and writing knowledge the generator reads on every request. Plain markdown, so anyone can improve it without touching code.

- `rules/`: how the model must behave.
  - `facts.md`: what it may write (product descriptions, working names, typical items marked as assumptions) and what it may never invent (phone numbers, prices, years, reviews).
  - `memory.md`: how to keep the business brief complete from turn to turn.
  - `structure.md`: which sections, in what order.
  - `editing.md`: how to apply chat changes without losing content.
- `copy/writing.md`: tone, banned phrases, Hindi and English.
- `design/`:
  - `direction.md`: the art director's method. Read the business, name the category's rut, mine the business's own world, write three complete directions with a conventionality score. Used by the planning call only.
  - `fonts.md`: the allowed fonts (Fontshare and Google, with Devanagari options) and how to load them. Used by both calls.
  - `craft.md`: how the designer commits to a direction: composition moves, type, colour, material without photos, details, and the tells of generated sites to refuse.
  - `motion.md`: one authored moment; easing, durations, CSS scroll-driven animation, Motion and Lenis.
  - `build.md`: HTML, Tailwind, the exact outside files allowed, mobile, links, accessibility.
  - `output.md`: the exact response format and how to write edits.
- `playbooks/`: one file per kind of business (food, professional, education, health, beauty, retail, startup, general): the visitor's needs, the category's rut, and where to find material for directions.

How a new site or a redesign is designed:
1. **Plan** (`lib/llm/direction.ts`): the planner gets `direction.md` and `fonts.md` as its system prompt, the owner's message, the brief, the playbook and two random "lenses" (places to look for material), and returns three directions with conventionality scores.
2. **Draw**: one direction is picked with p ∝ exp(-conventionality / 0.3), so the boldest is chosen about 60% of the time and the safest about 10%. The other two are offered to the owner as "Try …" chips.
3. **Build**: the chosen direction goes into the request inside `<direction>`, and the designer commits to it.
4. **Check** (`lib/site/check.ts`): besides safety and facts, plain code flags the tells (no display font, generic fonts only, gradient text, purple gradients, eyebrows, side bars, emoji icons, content hidden until a script runs, Tailwind directives in `<style>`) and the one free repair pass fixes them.

How they're used (`lib/llm/prompt.ts`):
- `design/` (except `direction.md`), `rules/` and `copy/` go into the builder's system prompt. It's identical on every request, so Anthropic's prompt caching makes it cheap after the first call.
- One playbook goes into each request, picked by keywords from the business category and the owner's messages (`lib/llm/playbooks.ts`).

To add knowledge, add or edit a markdown file. Keep files short and specific: the model follows concrete rules and examples better than long essays. New playbooks also need a keyword line in `lib/llm/playbooks.ts`.
