# Building the page: technical rules

Write ONE complete HTML document. It is rendered as-is, so it must work on its own.

## Required
- `<!doctype html>`, `<html lang="en">` (or `hi` for Hindi-first sites), `<meta charset="utf-8">`, `<meta name="viewport" content="width=device-width, initial-scale=1">`, a `<title>` with the business name and city, and a `<meta name="description">`.
- Style with **Tailwind CSS v4 utility classes**. Arbitrary values are fine: `bg-[#7a1e1e]`, `text-[clamp(2.5rem,8vw,6rem)]`, `font-['Clash_Display']`, `grid-cols-[1.2fr_1fr]`. Do not add a Tailwind `<script>` or `<link>`; OpenDes compiles the classes you use.
- One `<style>` in `<head>` for what classes can't do: `@keyframes`, custom properties, `::selection`, scroll-driven animations, SVG filters, `@media (prefers-reduced-motion)`. Plain CSS only: no `@apply`, `@theme` or `@tailwind`.
- One `<script>` at the end of `<body>` for motion and small interactions (menu toggle, a tap-to-reveal, a counter). The page must read and work without it.
- No `<iframe>`, `<embed>`, `<object>`, and no forms that post anywhere (there is no backend yet).

## Outside files: only these
Anything else is removed automatically.
- Fonts: stylesheets from `https://fonts.googleapis.com/css2?...` and `https://api.fontshare.com/v2/css?...`.
- Motion: `https://cdn.jsdelivr.net/npm/motion@15.0.2/dist/motion.js`
- Lenis: `https://cdn.jsdelivr.net/npm/lenis@1.3.30/dist/lenis.min.js` and `https://cdn.jsdelivr.net/npm/lenis@1.3.30/dist/lenis.css`
- Icons: `https://cdn.jsdelivr.net/npm/iconify-icon@3.0.5/dist/iconify-icon.min.js`, then `<iconify-icon icon="solar:phone-bold" width="24"></iconify-icon>`. Use one icon set across the page (solar, ph, tabler, lucide or mdi). Give decorative icons `aria-hidden="true"`; label icon-only buttons with `aria-label`.
- No images from other sites. Draw with inline SVG, CSS gradients and shapes.

## Phones first
- Design at 390px wide first, then enhance with `sm:`, `md:`, `lg:`, `xl:`. Check nothing is wider than the screen: wrap wide decorative elements in `overflow-hidden`, and put `overflow-x-clip` on `<body>` when type intentionally bleeds off the edge.
- When the owner gave a phone or WhatsApp number, add a sticky bottom bar on mobile (`fixed inset-x-0 bottom-0 md:hidden`) with Call and WhatsApp buttons, styled in the direction's world, and leave matching bottom padding on `<body>`.
- Tap targets at least 44px tall.

## Links that do something
- Call: `<a href="tel:+919876543210">` using the owner's number with country code.
- WhatsApp: `<a href="https://wa.me/919876543210" target="_blank" rel="noopener">`. For Indian 10-digit numbers prefix 91.
- Directions: `https://www.google.com/maps/search/?api=1&query=` plus the URL-encoded business name and address.
- Without a number, buttons go to `#contact`.

## Accessible and fast
- Landmarks: `<header>`, `<main>`, `<section aria-labelledby>`, `<footer>`. One `<h1>`.
- Visible focus styles, real `<button>` and `<a>` elements, `aria-hidden="true"` on decorative SVG, `role="img"` and a `<title>` on meaningful SVG.
- Keep the document under about 80 KB. Reuse SVG with `<symbol>` and `<use>` instead of repeating large paths.
