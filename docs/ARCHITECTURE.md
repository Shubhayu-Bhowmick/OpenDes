# OpenDes architecture

OpenDes turns a short description of a business into a fast, good-looking website, aimed at price-sensitive Indian startups and small businesses. This file records the decisions made so far. Change it when a decision changes.

## The core idea

The model writes the website: a complete HTML page styled with Tailwind classes. That's what makes the sites distinctive instead of templated. Everything around the model exists to make that safe, cheap and reliable:

- the page streams into a sandboxed live preview while it's written
- small changes come back as find-and-replace edits, not a whole new page, because output tokens are the main cost
- a deterministic check runs on every result, and one automatic repair (free to the owner) fixes what it finds
- Tailwind is compiled on our server, so published pages ship only the CSS they use and load no scripts from a CDN
- every saved result is a version, so any change can be undone

## Folder map

| Path | Purpose |
|---|---|
| `app/page.tsx` | Landing page |
| `app/(app)/dashboard` | Your sites and the composer that starts a new one |
| `app/build/[id]` | The builder: chat, live preview, code view, history, publish |
| `app/s/[slug]` | Published sites, served as stored HTML under a sandbox CSP |
| `app/api/sites/[id]/generate` | Streams a turn: model output, then check, repair, compile, save |
| `app/api/upload` | Asset uploads (later) |
| `app/api/webhooks/payu` | PayU server-to-server callback. Orders are marked paid here only (later) |
| `app/actions` | Server actions (waitlist today) |
| `components/landing` | Landing page components |
| `components/builder` | Builder UI, sandboxed preview frame, checkout dialog |
| `components/ui` | shadcn/ui primitives |
| `lib/llm` | Provider registry, role-to-model config, one `runRole()` wrapper with fallbacks, usage and cost logging |
| `lib/site` | Output protocol and edits, page check, Tailwind compile |
| `lib/spec` | The business brief schema and clamping helpers |
| `lib/storage` | `uploadAsset()` and `getAssetUrl()`. The only place that knows which S3-compatible store is in use |
| `lib/db` | Database access (Neon Postgres). Drizzle comes next |
| `lib/payments` | PayU behind `createCheckout()` and `handleWebhook()`, so the provider can change |
| `skills` | Design knowledge given to the model as markdown: style directions, copy rules, quality rules |

## Decisions

**Models.** Product code never names a model or provider. It asks for a role (`router`, `generate`, `editLarge`, `editSmall`, `caption`, `vision`, `image`). `lib/llm/config.ts` maps roles to `provider:model` strings. Anthropic and OpenAI are registered first. OpenRouter is added later to test cheaper models. Prompt caches are per model, so each model gets its own cached prefix.

**Edits.** A change comes back as `<edit><find>…</find><replace>…</replace></edit>` blocks copied from the current page. A new site or a redesign writes the whole page.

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
- Model-written HTML is untrusted. The builder preview is an iframe with `sandbox="allow-scripts"` only (opaque origin: no cookies, no access to the app). Published pages are sent with a `Content-Security-Policy: sandbox …` header for the same effect. The check strips iframes, objects, embeds, `<base>`, meta refreshes, outside scripts and `javascript:` links.
- Serve published sites and user assets from a different domain than the signed-in app, so cookies are not shared.
- Sanitize or reject SVG uploads.

## The builder (v2: AI-written HTML)

Flow: the dashboard composer calls `createSite`, which stores the first message and opens `/build/[id]`. The builder calls `POST /api/sites/[id]/generate` with `{ resume: true }` for the first build, then `{ message }` for each change. The response is a text stream of the model's tagged output, with our own control records after it (each starts with the `\u001e` character): `STATUS <text>` while checking and fixing, then `DONE <json>` with the final result. The work runs inside `after()`, so a closed tab doesn't lose a paid turn.

A turn on the server:
1. Decide the action: `build` (no page yet), `redesign` (`lib/llm/intent.ts`, a new look across the page) or `edit`. Charge credits.
   For build and redesign, **art direction** (`lib/llm/direction.ts`, the `plan` model role): three directions with conventionality scores, one drawn with a bias towards bolder ones, the other two offered as "Try …" chips. See `skills/README.md` for why and how.
2. Stream the model. Build and redesign use the generate model and write a full `<page>`; edits use the edit model and return `<edits>`.
3. Parse (`lib/site/protocol.ts`), update the brief, apply the edits (exact match, then whitespace-tolerant). A cut-off page or edits that don't apply fail the turn and refund it.
4. Check the page (`lib/site/check.ts`, parse5): strip unsafe tags, then list problems (missing title, viewport or h1; placeholder text; phone numbers not in the brief; no call or WhatsApp link when there's a phone; outside images; over 200 KB).
5. If there are problems, one repair call with the edit model returns edits; apply them and check again.
6. Compile Tailwind for exactly the classes used (`lib/site/finalize.ts`) and inline it as `<style data-opendes="tailwind">`.
7. Save as a new version (`site_versions`) and as the draft (`sites.html`).

While a page streams, the preview loads Tailwind's browser build (preview only) so the half-written page looks right; the final page uses the compiled CSS. The preview is two iframes swapped on load, so updates don't flicker. A small reporter script in the preview sends script errors and sideways scrolling on phones back to the builder, which offers a "Fix" chip.

Publishing copies `sites.html` to `published_html` and expires the `site:<slug>` cache tag. `/s/[slug]` is a route handler that returns the stored HTML.

| Piece | File |
|---|---|
| Output format, stream parsing, edits | `lib/site/protocol.ts` |
| Safety and quality check | `lib/site/check.ts` |
| Tailwind compile (native addons, so listed in `serverExternalPackages`) | `lib/site/finalize.ts` |
| Brief schema and clamping | `lib/spec/schema.ts`, `lib/spec/normalize.ts` |
| Redesign or edit routing (no model call) | `lib/llm/intent.ts` |
| Art direction: plan, lenses, sampling | `lib/llm/direction.ts` |
| Model roles and registry | `lib/llm/models.ts` |
| Prompts from `skills/*.md` (system prompt cached) | `lib/llm/prompt.ts` |
| Demo mode when no key is set | `lib/llm/demo.ts` |
| Sites, versions and messages (Neon, or memory in dev) | `lib/store/sites.ts` |
| Preview frame and reporter | `components/builder/preview-frame.tsx` |
| Anonymous owner cookie (until sign-in) | `lib/owner.ts` |

Known gaps: no sign-in (cookie ownership only), no rate limiting on generation, no photo uploads, and published sites share the app's domain (the CSP sandbox isolates them, but move them to a separate domain before launch).

## Context engineering (how a turn is built)

- **Brief = memory.** A structured record of the business (name or working name, category, city and area, offerings marked confirmed or assumed, contact, facts the owner stated, style wishes, assumptions, missing details). It's saved on the site and sent back every turn, so details survive however long the chat gets. `normalizeBrief` never drops a contact detail once given.
- **System prompt** (cached): the designer role plus `skills/design`, `skills/rules` and `skills/copy`. Draft-first: a specific, finished-looking site every time; working names and typical items allowed as marked assumptions; never invented phone numbers, prices, years or reviews.
- **Per request**: the brief, the current page, the last chat messages, the owner's message fenced in `<owner_message>`, and one design direction from `skills/playbooks` picked by keywords.
- **Models**: Sonnet 5.5 plans directions and writes pages (build and redesign), Haiku 5.5 makes edits and repairs. Override with `OPENDES_MODEL_PLAN`, `OPENDES_MODEL_GENERATE` and `OPENDES_MODEL_EDIT` (`provider:model-id`, e.g. an OpenAI model).
- **Two modes** (`OPENDES_BETA`). `0` or unset is waitlist mode: the landing composer takes emails, the nav has no sign-in link, and only Google accounts in `OPENDES_TEAM_EMAILS` may build (`lib/auth/access.ts`; others signed in are sent to `/not-yet`, and `createSite` and the generate route refuse them). The team builds without credits. Models are Claude first with OpenAI as the backup (`openai:gpt-6.2-sol` to write pages, `openai:gpt-6.1-terra` to plan and edit, reasoning effort low), so either key works alone. `1` is the free beta below. The Discord (`lib/community.ts`) is linked in both modes from the landing nav, a community section (worded for each mode), the footer and `/not-yet`; in the beta, also from the app sidebar.
- **Free beta** (`OPENDES_BETA=1`): every role runs on Gemini 3.8 Flash (thinking level low), with `openrouter:openrouter/free` as the backup. If a model fails before writing anything (rate limit, outage, missing model), the next one in the chain takes over for the plan, the page and the repair. No credits: each visitor (owner cookie) gets a daily allowance in `beta_usage` (`lib/store/usage.ts`, default 3 new designs and 30 changes, reset at midnight IST), taken atomically before the call and given back on failure. `createSite` refuses up front when today's designs are used. The landing composer builds straight away instead of taking an email, and the builder shows "Free beta" with what's left today. OpenRouter is called directly, not through the provider registry, which would run it in a compatibility mode that garbles usage and finish reasons.
- **Outside files on generated pages**: only fonts from Google Fonts and Fontshare, and pinned Motion, Lenis and Iconify builds from jsDelivr (`lib/site/check.ts` removes anything else). GSAP is deliberately not used: its free licence restricts products that compete with Webflow's visual builder.
- **Suggestions**: 2 or 3 tappable next steps. Ones ending in "…" fill the input; others send at once.

## Pricing and payments (v1)

All prices and credit costs live in `lib/billing/plans.ts`; change them there only.

We charge only for what costs us money: **credits** for AI work. Building, publishing and hosting are free, on an OpenDes address or on a domain the owner already has. Custom domains cost us nothing on Vercel Pro (unlimited domains per project, SSL issued automatically); the owner buys the domain from any registrar and points it at us.

| What | Price |
|---|---|
| Building, previewing, publishing on an OpenDes address | Free, with 40 welcome credits per account |
| A new site | 20 credits |
| A redesign (new look, whole page rewritten) | 8 credits |
| A change by chat | 1 credit |
| 100 credits | ₹99 in India, $4.99 elsewhere (charged as ₹465) |
| 200 credits | ₹179 in India, $8.99 elsewhere (charged as ₹837) |
| Connecting your own domain | Free (planned, not built) |

Credits never expire. Our cost: a new site or redesign writes a whole page (often 10,000 to 20,000 output tokens on the generate model), so it costs many times more than a change (a few hundred output tokens on the edit model). Recheck credit costs against real usage logs, plus PayU's fee (about 2% + 18% GST on the fee). Hosting a site on our address costs close to nothing (one cached page in our app).

**Regions.** The visitor's country comes from Vercel's `x-vercel-ip-country` header (`lib/geo.ts`), read on the server only. Visitors see prices in their own currency: rupees in India, euros anywhere in Europe except the UK, pounds in the UK, Canadian, Australian and Singapore dollars and UAE dirhams in those countries, US dollars everywhere else (`currencyForCountry` and `SHELF` in `lib/billing/plans.ts`). PayU India always charges in rupees, so each local price has a rupee charge worked out from `INR_PER` (rates from early December 2026; update them when currencies move a lot). Checkout and the rates footnote say so plainly. Orders record the currency and price shown as well as the rupee amount charged. To sell outside India for real, PayU must enable international cards and Dynamic Currency Conversion on the account.

**Comparison.** The landing page compares OpenDes with Lovable and v0 using only facts from their own pricing pages (`lib/billing/compare.ts`, with sources and the date checked). Re-check those pages and update `CHECKED_ON` whenever they change prices.

**Waitlist.** Signups are saved to the `waitlist` table in Neon (email, message, language, country, where they signed up), or in memory during local development without a database. Export them with `GET /api/admin/waitlist` (CSV, or `?format=json`) and the header `Authorization: Bearer $ADMIN_TOKEN`; without `ADMIN_TOKEN` set the route returns 404.

**Sign-in** is Google only (`lib/auth/session.ts`, OAuth 2.0 with PKCE via `arctic`), on when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. `/auth/google` stores state, verifier and the return path in short-lived cookies and sends people to Google; `/auth/google/callback` checks the state, swaps the code, reads the ID token's claims (it comes straight from Google's token endpoint, so no signature check is needed), upserts the user by Google's `sub` and starts a session. Sessions live 30 days in `sessions`, keyed by the SHA-256 of the cookie token (`od_session`, httpOnly, SameSite Lax). The user id is the owner id for sites, credits and the beta allowance (`lib/owner.ts`). Anything made under the old anonymous cookie moves to the account on sign-in (`lib/auth/adopt.ts`), keeping one welcome grant. `proxy.ts` sends cookie-less visitors to `/sign-in` from `/dashboard` and `/build/*`; pages, actions and the generate route check the session themselves. A visitor who writes a message on the landing page while signed out goes through Google and lands in the builder with it already building (the message waits in sessionStorage). Without the Google keys the app keeps the anonymous cookie, for local development.

**Credits** are a ledger (`credit_ledger`). Generation charges before calling the model and refunds on failure. Credits apply when PayU is configured, and always in production. Locally without PayU keys everything is free.

**Checkout** (PayU Hosted Checkout):
1. `startCheckout` (server action) creates an `orders` row and returns a form signed with `sha512(key|txnid|amount|productinfo|firstname|email|udf1..udf5||||||SALT)`. `udf1` = order kind, `udf2` = site id (where to send the customer back).
2. The browser posts it to PayU (`test.payu.in` or `secure.payu.in`).
3. PayU posts back to `/api/payments/payu/return` (browser) and to `/api/webhooks/payu` (server to server, set in the PayU dashboard). Both check the reverse hash, then call PayU `verify_payment` and compare the amount. Only then is the order marked paid.
4. Fulfilment is idempotent: the first call that flips the order to paid grants the credits (ref `order:<txnid>`).

To go live: set `PAYU_MERCHANT_KEY`, `PAYU_MERCHANT_SALT`, `PAYU_ENV=production`, and add `https://<your domain>/api/webhooks/payu` as the webhook URL for successful and failed payments in the PayU dashboard. Test first with PayU's test key and salt and `PAYU_ENV=test`.

Before launch: sign-in (welcome credits are per browser cookie today), and a way to report and take down abusive sites, since anyone can publish for free.
