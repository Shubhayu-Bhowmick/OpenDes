# Skills

Design and writing knowledge the generator reads on every request. Plain markdown, so anyone can improve it without touching code.

- `rules/`: hard rules. `truth.md` (never invent facts), `structure.md` (which sections, in what order), `editing.md` (how to apply chat changes).
- `copy/`: how to write. `writing.md` covers tone, banned phrases and Hindi/English.
- `styles/`: extra notes on themes. The theme list itself is generated from `lib/spec/themes.ts`, so colours and fonts live in one place.

`lib/llm/prompt.ts` loads every `.md` file here (except this README) in a fixed order and puts them in the system prompt. The prompt is identical across requests, so Anthropic prompt caching makes it cheap after the first call.

To add knowledge, add a markdown file. Keep files short and specific: the model follows concrete rules better than long essays.
