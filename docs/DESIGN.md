# OpenDes design system

One dark theme for the marketing site and the app. Tokens live in `app/globals.css`.

## Layout
- The **composer** is the centre of every entry screen: a large rounded chat box over the Subah glow, with prompt chips under it.
- A **panel** (`rounded-[30–34px]`, `bg-surface-1/90`, blur) rises over the bottom of the glow and holds examples or the user's sites.
- App: 264px sidebar on the left; the main area is an inset rounded frame. On mobile the sidebar becomes a drawer.

## Colour
| Token | Use |
|---|---|
| `bg` #0A0B10 | page |
| `surface-1/2/3` | panels, cards, hover and active fills |
| `line`, `line-strong` | white hairlines at 8% and 14% |
| `fg`, `fg-muted`, `fg-subtle` | text levels |
| `neel`, `kesar`, `haldi` | the Subah glow and the focus ring only |
| `mehndi` | success |

Primary buttons are `fg` on `bg` (white pills). Colour is not used for buttons.

## Type
Bricolage Grotesque throughout. Headings use `font-display` (600, −0.035em, 1.02). Body text is 17px.

## Radii
10 (small controls) · 14 (icon tiles) · 18–20 (inner cards) · 24–28 (cards, composer) · 30–34 (panels) · full (buttons, pills, tabs).

## Motion
- Easing `--ease-soft` = cubic-bezier(0.22, 1, 0.36, 1). Springs: stiffness 260–420, damping 32–38.
- First screen: `.rise` blur-in, staggered with `--d`.
- Content swaps (composer steps, tabs, placeholder): opacity plus 6px blur plus 6px y.
- Active indicators (tabs, language, sidebar) slide with a shared `layoutId`.
- Subah drifts slowly (20–26s). Nothing else moves on its own.
- Everything respects `prefers-reduced-motion` (CSS media query, plus `MotionConfig reducedMotion="user"`).
