# Building the page: technical rules

Write ONE complete HTML document. It is rendered as-is, so it must work on its own.

## Required
- `<!doctype html>`, `<html lang="en">` (or `hi` for Hindi-first sites), `<meta charset="utf-8">`, `<meta name="viewport" content="width=device-width, initial-scale=1">`, a `<title>` with the business name and city, and a `<meta name="description">`.
- Style with **Tailwind CSS v4 utility classes**. Arbitrary values are fine: `bg-[#7a1e1e]`, `text-[clamp(2.5rem,8vw,6rem)]`, `font-['Fraunces']`. Do not add a Tailwind <script> or <link>; OpenDes compiles the classes you use.
- Fonts: Google Fonts `<link>` tags in <head>, then use them with `font-['Font Name']` classes or in your <style>.
- You may add one `<style>` in <head> for things classes can't do well: @keyframes, custom properties, `@media (prefers-reduced-motion: reduce)`.
- You may add one small `<script>` at the end of <body> for progressive enhancement (reveal on scroll, a menu toggle, a marquee). The page must work fully without it. No outside scripts, no frameworks, no tracking.
- No outside images. Use inline `<svg>` (with `aria-hidden="true"` when decorative), CSS gradients and shapes.
- No <iframe>, <embed>, <object> or forms that post anywhere (there's no backend yet).

## Phones first
- Design at 390px wide first, then enhance with `sm:`, `md:`, `lg:`.
- When the owner gave a phone or WhatsApp number, add a sticky bottom bar on mobile (`fixed inset-x-0 bottom-0 md:hidden`) with Call and WhatsApp buttons, and leave matching bottom padding on <body> so it never covers content.
- Tap targets at least 44px tall.

## Links that do something
- Call: `<a href="tel:+919876543210">` using the owner's number with country code.
- WhatsApp: `<a href="https://wa.me/919876543210" target="_blank" rel="noopener">`. Use the owner's WhatsApp number; for Indian 10-digit numbers prefix 91.
- Directions: `https://www.google.com/maps/search/?api=1&query=` plus the URL-encoded business name and address.
- Without a number, buttons go to `#contact`.

## Accessible and fast
- Semantic landmarks: <header>, <main>, <section aria-labelledby>, <footer>. One <h1>.
- Visible focus styles (`focus-visible:outline`), real <button> and <a> elements, alt text or aria-hidden on SVG.
- Keep the whole document under about 60 KB.
