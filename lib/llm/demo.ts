import "server-only";
import type { Generation, SiteSpec } from "@/lib/spec/schema";
import type { ThemeId } from "@/lib/spec/themes";

/*
  Demo mode: used when no AI key is configured, so the builder can be tried
  end to end. It fills a template from simple keyword matching. Clearly
  labelled as demo output in the reply.
*/

const CITIES = [
  "Mumbai", "Delhi", "Bengaluru", "Bangalore", "Hyderabad", "Ahmedabad", "Chennai", "Kolkata", "Pune",
  "Jaipur", "Lucknow", "Kanpur", "Nagpur", "Indore", "Bhopal", "Patna", "Vadodara", "Surat", "Ludhiana",
  "Agra", "Nashik", "Rajkot", "Varanasi", "Kochi", "Coimbatore", "Madurai", "Mysuru", "Chandigarh",
  "Guwahati", "Bhubaneswar", "Dehradun", "Rishikesh", "Udaipur", "Jodhpur", "Raipur", "Ranchi", "Noida",
  "Gurugram", "Goa", "Visakhapatnam", "Thiruvananthapuram", "Amritsar", "Siliguri",
];

type Kind = { theme: ThemeId; match: RegExp; offerings: string[]; cta: string; display: "menu" | "cards" };

const KINDS: Kind[] = [
  { theme: "mithai", match: /sweet|mithai|bakery|cake|restaurant|food|caterer|dhaba|tiffin|namkeen/i, offerings: ["House specials", "Festive boxes", "Party orders", "Daily fresh"], cta: "Order on WhatsApp", display: "menu" },
  { theme: "ledger", match: /\bca\b|chartered|account|tax|gst|lawyer|legal|advocate|consult|insurance|finance/i, offerings: ["GST filing", "Income tax returns", "Bookkeeping", "Company registration"], cta: "Book a call", display: "cards" },
  { theme: "chalk", match: /class|coaching|tuition|school|academy|course|teacher|institute/i, offerings: ["Class 11", "Class 12", "Weekly tests", "Doubt sessions"], cta: "Book a free demo", display: "cards" },
  { theme: "clinic", match: /clinic|doctor|dental|dentist|physio|hospital|lab|pharmacy|vet|health/i, offerings: ["Consultation", "Check-ups", "Treatment", "Follow-up visits"], cta: "Book an appointment", display: "cards" },
  { theme: "studio", match: /salon|beauty|parlour|parlor|boutique|tailor|makeup|bridal|spa|florist/i, offerings: ["Haircut and styling", "Facials", "Bridal makeup", "Mehendi"], cta: "Book on WhatsApp", display: "menu" },
  { theme: "mitti", match: /organic|farm|yoga|ayurved|homestay|pottery|handmade|craft/i, offerings: ["Morning batch", "Evening batch", "Private sessions", "Workshops"], cta: "Message us", display: "cards" },
  { theme: "bazaar", match: /shop|store|mobile|repair|electronic|hardware|kirana|mart/i, offerings: ["Repairs", "New stock", "Accessories", "Home delivery"], cta: "Call the shop", display: "menu" },
];

export function demoGeneration(message: string, language: SiteSpec["language"]): Generation {
  const kind = KINDS.find((k) => k.match.test(message));
  const theme: ThemeId = kind?.theme ?? "dusk";
  const first = message.split(/[,.\n]/)[0]?.trim() ?? "";
  const name = first && first.length <= 40 ? first : "Your business";
  const city = CITIES.find((c) => new RegExp(`\\b${c}\\b`, "i").test(message));
  const phone = message.match(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/)?.[0]?.replace(/[\s-]/g, "");
  const wantsWhatsApp = /whats\s?app/i.test(message);
  const action = phone ? (wantsWhatsApp ? "whatsapp" : "call") : "contact";
  const where = city ? ` in ${city}` : "";

  const site: SiteSpec = {
    name,
    tagline: `${kind ? kind.offerings[0] : "Good work"}${where}`,
    city,
    language,
    theme,
    contact: { phone, whatsapp: wantsWhatsApp ? phone : undefined },
    sections: [
      {
        type: "hero",
        layout: kind?.display === "menu" ? "left" : "center",
        heading: `${name}${where}`,
        subheading: message.length > 200 ? `${message.slice(0, 197)}…` : message,
        primary: { label: kind?.cta ?? "Get in touch", action },
        facts: city ? [city] : [],
      },
      {
        type: "offerings",
        heading: "What we offer",
        display: kind?.display ?? "cards",
        items: (kind?.offerings ?? ["Our main service", "Custom orders", "Advice", "Delivery"]).map((n) => ({
          name: n,
          detail: "Tell OpenDes more and this will describe your real offer.",
        })),
      },
      {
        type: "steps",
        heading: "How to order",
        items: [
          { title: "Message us", text: "Tell us what you need on WhatsApp or by phone." },
          { title: "We confirm", text: "We reply with the details and a time." },
          { title: "Done", text: "Collect it or get it delivered." },
        ],
      },
      { type: "contact", heading: "Get in touch" },
    ],
  };

  return {
    reply:
      "Demo mode: this draft was made from a template because no AI key is set. Add ANTHROPIC_API_KEY to .env.local for real generation.",
    brief: {
      workingName: name,
      category: kind?.theme ?? "small business",
      city,
      offerings: (kind?.offerings ?? []).map((n) => ({ name: n, confirmed: false })),
      contact: { phone, whatsapp: wantsWhatsApp ? phone : undefined },
      facts: [],
      style: [],
      assumptions: ["demo template"],
      missing: phone ? ["business name"] : ["business name", "phone number"],
    },
    site,
    suggestions: phone ? ["Our shop is called …"] : ["Our shop is called …", "Our phone number is …"],
  };
}

/** Streams a JSON object in small chunks, so demo mode builds up like the real thing. */
export function streamJson(value: unknown, chunkSize = 26, delayMs = 32): ReadableStream<string> {
  const text = JSON.stringify(value);
  let index = 0;
  return new ReadableStream<string>({
    async pull(controller) {
      if (index >= text.length) {
        controller.close();
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      controller.enqueue(text.slice(index, index + chunkSize));
      index += chunkSize;
    },
  });
}
