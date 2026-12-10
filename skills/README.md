# Skills

Design and writing knowledge the generator reads on every request. Plain markdown, so anyone can improve it without touching code.

- `rules/`: how the model must behave.
  - `facts.md`: what it may write (product descriptions, working names, typical items marked as assumptions) and what it may never invent (phone numbers, prices, years, reviews).
  - `memory.md`: how to keep the business brief complete from turn to turn.
  - `structure.md`: which sections, in what order.
  - `editing.md`: how to apply chat changes without losing content.
- `copy/writing.md`: tone, banned phrases, Hindi and English.
- `design/`: how to design and build the page: `craft.md` (aesthetic direction, avoiding AI-made looks), `build.md` (HTML, Tailwind, mobile, links, accessibility), `output.md` (the exact response format and how to write edits).
- `playbooks/`: one file per kind of business (food, professional, education, health, beauty, retail, startup, general).

How they're used (`lib/llm/prompt.ts`):
- `design/`, `rules/` and `copy/` go into the system prompt. It's identical on every request, so Anthropic's prompt caching makes it cheap after the first call.
- One playbook goes into each request, picked by keywords from the business category and the owner's messages (`lib/llm/playbooks.ts`).

To add knowledge, add or edit a markdown file. Keep files short and specific: the model follows concrete rules and examples better than long essays. New playbooks also need a keyword line in `lib/llm/playbooks.ts`.
