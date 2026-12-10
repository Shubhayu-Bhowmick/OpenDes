import "server-only";
import type { Brief } from "@/lib/spec/schema";

/*
  Demo mode: used when no AI key is configured, so the builder can be tried
  end to end. It writes a simple page from keyword matching, in the same
  tagged format the model uses, clearly labelled as demo output.
*/

const CITIES = [
  "Mumbai", "Delhi", "Bengaluru", "Bangalore", "Hyderabad", "Ahmedabad", "Chennai", "Kolkata", "Pune",
  "Jaipur", "Lucknow", "Kanpur", "Nagpur", "Indore", "Bhopal", "Patna", "Vadodara", "Surat", "Ludhiana",
  "Agra", "Nashik", "Rajkot", "Varanasi", "Kochi", "Coimbatore", "Madurai", "Mysuru", "Chandigarh",
  "Guwahati", "Bhubaneswar", "Dehradun", "Rishikesh", "Udaipur", "Jodhpur", "Raipur", "Ranchi", "Noida",
  "Gurugram", "Goa", "Visakhapatnam", "Amritsar",
];

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function demoOutput(message: string): string {
  const first = message.split(/[,.\n]/)[0]?.trim() ?? "";
  const name = first && first.length <= 40 ? first : "Your business";
  const city = CITIES.find((c) => new RegExp(`\\b${c}\\b`, "i").test(message));
  const phone = message.match(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/)?.[0]?.replace(/\D/g, "").slice(-10);
  const brief: Brief = {
    workingName: name,
    category: "small business",
    city,
    offerings: [],
    contact: phone ? { phone, whatsapp: phone } : {},
    facts: [],
    style: [],
    assumptions: ["demo template"],
    missing: phone ? ["business name"] : ["business name", "phone number"],
  };
  const where = city ? ` in ${esc(city)}` : "";
  const call = phone
    ? `<a href="https://wa.me/91${phone}" class="inline-flex min-h-12 items-center rounded-full bg-emerald-700 px-6 font-semibold text-white">WhatsApp us</a>`
    : `<a href="#contact" class="inline-flex min-h-12 items-center rounded-full bg-stone-900 px-6 font-semibold text-white">Get in touch</a>`;
  const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)}${city ? `, ${esc(city)}` : ""}</title>
<meta name="description" content="${esc(name)}${where}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Manrope:wght@400;600&display=swap" rel="stylesheet">
</head>
<body class="bg-amber-50 text-stone-900 font-['Manrope']">
<header class="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
<span class="font-['Fraunces'] text-xl">${esc(name)}</span>
</header>
<main>
<section class="mx-auto max-w-5xl px-5 pb-20 pt-12">
<p class="text-sm font-semibold text-amber-800">Demo mode</p>
<h1 class="mt-3 max-w-3xl font-['Fraunces'] text-[clamp(2.6rem,8vw,5rem)] leading-[1.02]">${esc(name)}${where}</h1>
<p class="mt-5 max-w-xl text-lg text-stone-600">${esc(message.slice(0, 220))}</p>
<div class="mt-8">${call}</div>
</section>
<section id="contact" class="border-t border-stone-200 bg-white" aria-labelledby="contact-title">
<div class="mx-auto max-w-5xl px-5 py-16">
<h2 id="contact-title" class="font-['Fraunces'] text-3xl">Get in touch</h2>
<p class="mt-3 text-stone-600">${phone ? `Call or WhatsApp <a class="underline" href="tel:+91${phone}">+91 ${phone}</a>.` : "Add your phone number in the chat to show it here."}</p>
</div>
</section>
</main>
<footer class="mx-auto max-w-5xl px-5 py-8 text-sm text-stone-500">${esc(name)}${city ? `, ${esc(city)}` : ""}</footer>
</body>
</html>`;
  return [
    "<reply>Demo mode: this page comes from a simple template because no AI key is set. Add ANTHROPIC_API_KEY to .env.local for real designs.</reply>",
    `<brief>${JSON.stringify(brief)}</brief>`,
    `<page>\n${page}\n</page>`,
    `<suggestions>${JSON.stringify(phone ? ["Our shop is called …"] : ["Our shop is called …", "Our phone number is …"])}</suggestions>`,
  ].join("\n");
}

/** Streams text in small pieces, so demo mode builds up like the real thing. */
export async function* trickle(text: string, size = 60, delayMs = 15) {
  for (let i = 0; i < text.length; i += size) {
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    yield text.slice(i, i + size);
  }
}
