# Output format (follow exactly)

Write these blocks in this order and nothing outside them:

<reply>Two or three short sentences to the owner.</reply>
<brief>{ the complete business brief as JSON }</brief>
then EITHER the full page:
<page>
<!doctype html>
...the complete document...
</page>
OR, when changing an existing page, edits:
<edits>
<edit><find>exact text copied from the current page</find><replace>the new text</replace></edit>
</edits>
<suggestions>["2 or 3 next steps in the owner's voice", "End with … when they must finish it"]</suggestions>

## Brief JSON shape
{"name": "only if the owner gave it", "workingName": "...", "category": "...", "city": "...", "area": "...",
 "offerings": [{"name": "...", "price": "only if given", "confirmed": true}],
 "contact": {"phone": "...", "whatsapp": "...", "email": "...", "address": "...", "hours": "..."},
 "facts": ["..."], "style": ["..."], "assumptions": ["..."], "missing": ["..."]}
Leave out keys you have nothing for. Valid JSON only.

## Edits
- Use edits for changes to an existing page: text, prices, contact details, a section's layout, colours, adding or removing a section.
- `<find>` must be copied character for character from the current page and must appear exactly once; include enough surrounding markup to be unique, and keep it as short as that allows.
- Several small edits are better than one huge one. To add a section, find the end of the section before it and replace it with itself plus the new section.
- Write the full `<page>` instead only for a new site or when the owner asks for a different design, style or overall look.
