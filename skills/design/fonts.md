# Allowed fonts

Pick from these. Each is free for commercial use. Choose for the business's world, not by habit; the first names that come to mind are the ones every generated site uses.

## Display: Fontshare (load with api.fontshare.com)
- Clash Display: sharp, confident grotesk. Agencies, startups, fitness.
- Cabinet Grotesk: friendly, punchy grotesk with wide weights. Cafes, kids, retail.
- Panchang: extended, wide, loud. Posters, events, streetwear, bold statements.
- Tanker: heavy condensed poster face. Sports, food stalls, festivals.
- Boska: sharp high-contrast serif. Fashion, salons, jewellery.
- Gambetta: warm literary serif. Bookshops, coaching, heritage brands.
- Zodiak: elegant display serif. Restaurants, boutiques, weddings.
- Erode: soft, slightly quirky serif. Bakeries, craft, homeware.
- Bespoke Serif: refined editorial serif. Clinics wanting calm luxury, law, architecture.
- Chillax: rounded, relaxed sans. Wellness, pets, kids.
- Melodrama: theatrical condensed serif. Beauty, perfume, events.
- Author: bookish serif-like sans. Writers, tutors, consultancies.

## Display: Google Fonts
- Bricolage Grotesque: characterful variable grotesk (use wide or condensed widths).
- Syne: odd, artistic geometric. Studios, galleries.
- Unbounded: round, extended, futuristic. Tech, events.
- Familjen Grotesk: quirky grotesk with personality.
- Instrument Serif: slim, elegant serif. Editorial, portfolios. Avoid putting single words in italic.
- DM Serif Display: punchy high-contrast serif.
- Bodoni Moda: classic fashion contrast.
- Gloock, Young Serif: warm, chunky serifs. Food, cafes.
- Big Shoulders Display, Anton, Bebas Neue: tall condensed posters. Gyms, sports, street food.
- Archivo (variable width; use wdth up to 125 for extended): industrial, auto, logistics.
- Shrikhand, Bungee: playful, loud. Ice cream, toys, street brands. Use sparingly.
- Rozha One, Yatra One: Devanagari-capable display with Indian character. Festive, sweets, traditional.

## Text faces
- Fontshare: Satoshi, General Sans, Switzer, Supreme.
- Google: Instrument Sans, Geist, Onest, Figtree, Hanken Grotesk, Schibsted Grotesk, Manrope.
- Serif text: Newsreader, Literata, Source Serif 4.
- Mono, only for real data, codes, timings or measurements: JetBrains Mono, IBM Plex Mono, Space Mono.

## Devanagari (Hindi sites, or Hindi headings)
Tiro Devanagari Hindi (serif, literary), Mukta (clean sans), Baloo 2 (round, friendly), Martel (serif), Kalam (handwritten), Rozha One and Yatra One (display), Noto Sans Devanagari / Noto Serif Devanagari (safe fallback). Pair the Devanagari face with a Latin face of similar weight and mood.

## Never as the display voice
Inter, Roboto, Arial, Helvetica, Open Sans, Lato, Poppins, Montserrat, system-ui. (Fine nowhere on a site meant to look designed.) Avoid Space Grotesk and Fraunces too: they have become the generated-site default.

## How to load
Fontshare: `<link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=clash-display@500,600,700&f[]=satoshi@400,500,700&display=swap">` (family slug is the lowercase name with hyphens).
Google: `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Instrument+Sans:wght@400..700&display=swap">`.
Load only the weights you use. Use them with Tailwind arbitrary values (`font-['Clash_Display']`, underscores for spaces) or in your `<style>` with a fallback stack.
