# Skills

Design knowledge the model reads before it writes a site spec. Plain markdown, no provider-specific wording.

```
skills/
  styles/   one file per visual direction (tokens, type, spacing, section patterns, do and don't)
  copy/     how to write headlines, offers and calls to action for Indian small businesses
  rules/    quality rules that apply to every site (mobile first, contrast, image size, no fake proof)
```

How they are used:

1. A cheap router call looks at the business description and picks one style and one or two copy or rule files.
2. Only the chosen files go into the prompt, after the stable system prompt, so the prefix can be cached.
3. Every file stays short. If a rule matters, it is also checked in code after generation.

Add skills by testing them: generate the same 30 prompts with and without the change and compare the rendered sites.
