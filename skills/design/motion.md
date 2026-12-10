# Motion: one authored moment, then quiet

Motion should explain, reveal or reward. Plan one orchestrated moment (the direction names it), plus small feedback on press and hover. Scattered effects on every element read as generated.

## Feel
- Entering elements: strong ease-out, `cubic-bezier(0.23, 1, 0.32, 1)`. Moving on screen: `cubic-bezier(0.77, 0, 0.175, 1)`. Constant motion (marquees): linear. Never ease-in for things the visitor is waiting for.
- Durations: press feedback 120 to 160ms, hovers 150 to 250ms, reveals 500 to 900ms, a hero load sequence up to about 1.4s in total with staggered parts 60 to 120ms apart.
- Nothing appears from nothing: start reveals from `opacity: 0; transform: translateY(16px) scale(0.98)` or a `clip-path: inset(0 0 100% 0)` wipe, not `scale(0)`.
- Reach past fade-up: clip-path wipes, mask reveals, letter-by-letter or line-by-line headline entrances, a drawn SVG line (`stroke-dashoffset`), a counter that settles, a sticky element that changes state as sections pass.

## Content must be visible without JavaScript
Never hide content in the markup with `opacity-0` waiting for a script. Either animate with CSS (keyframes run without JS), or set start states from the script itself (Motion's `animate` from-values), so a slow or failed script never leaves a blank page.

## Respect reduced motion
Wrap motion in `@media (prefers-reduced-motion: no-preference) { ... }` for CSS, and check `matchMedia('(prefers-reduced-motion: reduce)').matches` before running scripted motion. Reduced motion keeps opacity changes, drops movement.

## Techniques, lightest first
1. **CSS keyframes** for load sequences, marquees, idle loops. Define in your `<style>`.
2. **CSS scroll-driven animations** for reveals and progress tied to scroll, inside `@supports (animation-timeline: view())`:
   `.reveal { animation: rise both cubic-bezier(.23,1,.32,1); animation-timeline: view(); animation-range: entry 0% cover 30%; }` Browsers without support simply show the content.
3. **Motion** (the vanilla JS library, global `Motion`) when you need staggering, springs, scroll-linked values or in-view triggers:
   `<script src="https://cdn.jsdelivr.net/npm/motion@15.0.2/dist/motion.js"></script>` then
   `const { animate, inView, scroll, stagger } = Motion;`
   `animate(".hero-line", { opacity: [0, 1], y: [24, 0] }, { delay: stagger(0.08), duration: 0.8, ease: [0.23, 1, 0.32, 1] });`
   `inView(".chapter", (el) => { animate(el, { opacity: [0, 1], y: [24, 0] }, { duration: 0.7 }); });`
   `scroll(animate(".progress", { scaleX: [0, 1] }));`
4. **Lenis** smooth scrolling, only for long scroll-told pages (Illustrated world, chapters):
   `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/lenis@1.3.30/dist/lenis.css">` and `<script src="https://cdn.jsdelivr.net/npm/lenis@1.3.30/dist/lenis.min.js"></script>`, then `new Lenis({ autoRaf: true });` (skip under reduced motion).

No other animation libraries. Keep scripts at the end of <body>.

## Performance on cheap phones
Animate transform, opacity, clip-path and filter only. No animating width, height, top or box-shadow on scroll. Pause idle loops when off screen. Large blur filters are expensive; use them once at most.
