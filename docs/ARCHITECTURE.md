# OpenDes architecture

OpenDes turns a short description of a business into a fast, good-looking website, aimed at price-sensitive Indian startups and small businesses. This file records the decisions made so far. Change it when a decision changes.

## The core idea

The model does not write a website. It writes a **site spec**: validated JSON describing sections, copy and style tokens. OpenDes renders that spec with its own section components. This gives us:

- instant previews in the browser (no per-user sandbox, no build step)
- almost no broken output, because the spec is validated with Zod and bad output is retried
- hosting that costs close to nothing, because published sites are rendered from stored specs and cached
- consistent design quality, because the section components and style tokens are ours

## Folder map

| Path | Purpose |
|---|---|
| `app/page.tsx` | Landing page |
| `app/(app)/dashboard` | Signed-in builder: chat, preview, publish (later) |
| `app/s/[slug]` | Public published sites, rendered from the stored spec (later) |
| `app/api/chat` | Streams model output for the builder chat (later) |
| `app/api/upload` | Asset uploads (later) |
| `app/api/webhooks/payu` | PayU server-to-server callback. Orders are marked paid here only (later) |
| `app/actions` | Server actions (waitlist today) |
| `components/landing` | Landing page components |
| `components/sections` | Section components that render a site spec (hero, features, pricing, faq, footer and so on) |
| `components/ui` | shadcn/ui primitives |
| `lib/llm` | Provider registry, role-to-model config, one `runRole()` wrapper with fallbacks, usage and cost logging |
| `lib/spec` | Zod schema for the site spec and helpers to apply edits as diffs |
| `lib/storage` | `uploadAsset()` and `getAssetUrl()`. The only place that knows which S3-compatible store is in use |
| `lib/db` | Database access (Neon Postgres). Drizzle comes next |
| `lib/payments` | PayU behind `createCheckout()` and `handleWebhook()`, so the provider can change |
| `skills` | Design knowledge given to the model as markdown: style directions, copy rules, quality rules |

## Decisions

**Models.** Product code never names a model or provider. It asks for a role (`router`, `generate`, `editLarge`, `editSmall`, `caption`, `vision`, `image`). `lib/llm/config.ts` maps roles to `provider:model` strings. Anthropic and OpenAI are registered first. OpenRouter is added later to test cheaper models. Prompt caches are per model, so each model gets its own cached prefix.

**Edits.** The model returns diffs to the spec, not whole specs. Output tokens are the main cost.

**Storage.** Assets live in S3-compatible object storage. Neon Object Storage is used for development and uploads. Its free plan shares a small egress allowance with the database, so published-site assets move to Cloudflare R2 (free egress, Cloudflare CDN in front) before public launch. Only `lib/storage` changes.

**Database.** Neon Postgres, Singapore region. Keep the Vercel function region on Singapore too.

**Payments.** PayU India (switched from Cashfree in December 2026). One-time payments first; recurring (UPI AutoPay, cards) later.
- Checkout: PayU hosted checkout. The server builds the payment request and its SHA-512 hash with the merchant key and salt; the salt never reaches the browser.
- A payment counts only after the server checks it: verify the response hash, then confirm with PayU's server-to-server callback (`app/api/webhooks/payu`) or its verify-payment API. Never trust the browser redirect alone.
- Use a fresh transaction id per attempt and make the handler idempotent, since callbacks can repeat.
- Keys: `PAYU_MERCHANT_KEY`, `PAYU_MERCHANT_SALT`, `PAYU_ENV` (test or production).
- To check against PayU's current docs and our merchant agreement before building: exact hash field order, callback format, current fees (including UPI above Rs 2,000) and settlement time.

**Hosting.** Vercel Hobby while building. Move to Pro before taking the first payment or launching publicly, because Hobby is for non-commercial use.

**Not used on purpose.** LangChain and LangGraph (the flow is short and linear), per-user sandboxes (previews render in the browser), fake testimonials or customer logos in generated sites.

## Cost guardrails

- Prompt caching for the static prefix (system prompt, skills, schema, component catalog).
- Haiku-class model for small edits, escalate to the larger model if the output fails validation.
- Credits per user per day. Image generation is gated behind credits.
- Log model, tokens and cost for every call.

## Security notes

- API keys and the database URL live in `.env.local` and in Vercel settings only. Nothing secret uses a `NEXT_PUBLIC_` prefix.
- Sites are rendered from specs through our own components. Never render model-written HTML or JavaScript.
- Serve published sites and user assets from a different domain than the signed-in app, so cookies are not shared.
- Sanitize or reject SVG uploads.

## The builder (v1)

Flow: the dashboard composer calls `createSite` (server action), which stores the first message and opens `/build/[id]`. The builder page calls `POST /api/sites/[id]/generate` with `{ resume: true }`, and the model streams `{ reply, site }` JSON. `useObject` parses it as it arrives and the preview renders the partial site live. Every later chat message is an edit: the model receives the current spec plus recent chat and returns the full updated spec. Publishing (`publishSite`) copies the draft spec to `published_spec`, gives the site a slug and expires the `site:<slug>` cache tag. `/s/[slug]` renders the published spec, cached with `"use cache"`.

| Piece | File |
|---|---|
| Spec schema (what the AI writes) | `lib/spec/schema.ts` |
| Clamping and safety (lengths, phone numbers, links, CTA fallbacks) | `lib/spec/normalize.ts` |
| Curated themes (AI picks an id, never colours) | `lib/spec/themes.ts` |
| Renderer, shared by preview and live pages (container queries) | `components/sections/` |
| Model roles and registry | `lib/llm/models.ts` |
| System prompt from `skills/*.md` (cached by Anthropic) | `lib/llm/prompt.ts` |
| Demo mode when no key is set | `lib/llm/demo.ts` |
| Sites and messages (Neon, or memory in dev) | `lib/store/sites.ts` |
| Anonymous owner cookie (until sign-in) | `lib/owner.ts` |

Known gaps: no sign-in (cookie ownership only), no rate limiting on generation, no photo uploads, edits regenerate the full spec (simple but costs more than diffs), and opening the builder twice while the first build runs can start two builds.

## Context engineering (how a turn is built)

Each generation returns `{ reply, brief, site, suggestions }` (`lib/spec/schema.ts`).

- **Brief = memory.** A structured record of the business (name or working name, category, city and area, offerings marked confirmed or assumed, contact, facts the owner stated, style wishes, assumptions, missing details). It's saved on the site (`sites.brief`) and sent back on every turn, so details survive however long the chat gets. `normalizeBrief` never drops a contact detail once given, and `normalizeSpec` copies brief contacts onto the site.
- **System prompt** (cached): role, how a turn works, themes, and `skills/rules`, `skills/copy`, `skills/styles`. Draft-first: a specific site every time, working names and typical items allowed as marked assumptions, never invented phone numbers, prices, years or reviews.
- **Per request**: the brief, the current site, the last 10 chat messages, the owner's message fenced in `<owner_message>`, and one playbook from `skills/playbooks` picked by keywords (`lib/llm/playbooks.ts`).
- **Models**: Sonnet 5.5 builds, Haiku 5.5 edits. If Haiku's redesigns aren't good enough, route style or redesign requests to Sonnet at a higher credit cost.
- **Suggestions**: 2 or 3 tappable next steps from the model. Ones ending in "…" fill the input; others send at once.

## Pricing and payments (v1)

All prices and credit costs live in `lib/billing/plans.ts`; change them there only.

We charge only for what costs us money: **credits** for AI work. Building, publishing and hosting are free, on an OpenDes address or on a domain the owner already has. Custom domains cost us nothing on Vercel Pro (unlimited domains per project, SSL issued automatically); the owner buys the domain from any registrar and points it at us.

| What | Price |
|---|---|
| Building, previewing, publishing on an OpenDes address | Free, with 30 welcome credits per account |
| A new site | 10 credits |
| A change by chat | 1 credit |
| 100 credits | ₹99 in India, $4.99 elsewhere (charged as ₹465) |
| 200 credits | ₹179 in India, $8.99 elsewhere (charged as ₹837) |
| Connecting your own domain | Free (planned, not built) |

Credits never expire. Our cost: about ₹5 per new site (Sonnet 5.5) and under ₹0.50 per change (Haiku 5.5), plus PayU's fee (about 2% + 18% GST on the fee). Hosting a site on our address costs close to nothing (one cached page in our app).

**Regions.** The visitor's country comes from Vercel's `x-vercel-ip-country` header (`lib/geo.ts`), read on the server only. India sees rupees; every other country sees US dollars (`PRICE_BOOK` in `lib/billing/plans.ts`). PayU India always charges in rupees, so each dollar price has a fixed rupee charge, set at about ₹93 to the dollar (December 2026). Checkout says so plainly. Orders record the currency and price shown as well as the rupee amount charged. The landing page rates stream in per visitor; the rest of the page stays static. To sell outside India for real, PayU must enable international cards and Dynamic Currency Conversion on the account (through the PayU account manager). Update the rupee charges if the dollar moves a lot.

**Credits** are a ledger (`credit_ledger`). Generation charges before calling the model and refunds on failure. Credits apply when PayU is configured, and always in production. Locally without PayU keys everything is free.

**Checkout** (PayU Hosted Checkout):
1. `startCheckout` (server action) creates an `orders` row and returns a form signed with `sha512(key|txnid|amount|productinfo|firstname|email|udf1..udf5||||||SALT)`. `udf1` = order kind, `udf2` = site id (where to send the customer back).
2. The browser posts it to PayU (`test.payu.in` or `secure.payu.in`).
3. PayU posts back to `/api/payments/payu/return` (browser) and to `/api/webhooks/payu` (server to server, set in the PayU dashboard). Both check the reverse hash, then call PayU `verify_payment` and compare the amount. Only then is the order marked paid.
4. Fulfilment is idempotent: the first call that flips the order to paid grants the credits (ref `order:<txnid>`).

To go live: set `PAYU_MERCHANT_KEY`, `PAYU_MERCHANT_SALT`, `PAYU_ENV=production`, and add `https://<your domain>/api/webhooks/payu` as the webhook URL for successful and failed payments in the PayU dashboard. Test first with PayU's test key and salt and `PAYU_ENV=test`.

Before launch: sign-in (welcome credits are per browser cookie today), and a way to report and take down abusive sites, since anyone can publish for free.
