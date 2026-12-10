import { z } from "zod";
import { THEME_IDS } from "./themes";

/*
  The site spec: the only thing the AI writes. OpenDes renders it with its
  own components, so the AI can never produce broken code or layouts.

  This schema is deliberately loose (no length limits) because providers
  reject or mishandle many JSON-schema constraints. normalizeSpec() clamps
  everything afterwards.
*/

export const CTA_ACTIONS = ["whatsapp", "call", "contact", "link"] as const;

const cta = z.object({
  label: z.string().describe("2 to 4 words, e.g. 'Order on WhatsApp', 'Book a free demo'"),
  action: z
    .enum(CTA_ACTIONS)
    .describe("whatsapp/call need a number in contact. 'contact' scrolls to the contact section. 'link' needs href."),
  href: z.string().optional().describe("Only for action 'link': an https URL the user gave."),
});

const titled = z.object({ title: z.string(), text: z.string() });

const hero = z.object({
  type: z.literal("hero"),
  layout: z.enum(["center", "left", "split"]).describe("center: bold and simple. left: headline with a card of key items beside it. split: full colour block."),
  badge: z.string().optional().describe("Short line above the headline, e.g. 'Since 1998 in Indore' only if the user said so."),
  heading: z.string().describe("The headline. Under 9 words. Concrete, no clichés."),
  subheading: z.string().describe("One or two sentences saying what the business offers and for whom."),
  primary: cta,
  secondary: cta.optional(),
  facts: z.array(z.string()).optional().describe("Up to 3 very short facts from the user's message, e.g. 'Home delivery', 'Open 8am to 10pm'."),
});

const offerings = z.object({
  type: z.literal("offerings"),
  heading: z.string(),
  intro: z.string().optional(),
  display: z.enum(["cards", "menu", "list"]).describe("menu: a price board (food, salons, repairs). cards: services with descriptions. list: simple rows."),
  items: z.array(
    z.object({
      name: z.string(),
      detail: z.string().optional(),
      price: z.string().optional().describe("Only if the user gave it, written like '₹480 a kg' or 'from ₹1,500'."),
    }),
  ),
});

const highlights = z.object({
  type: z.literal("highlights"),
  heading: z.string(),
  items: z.array(titled).describe("3 to 6 reasons to choose this business, based on what the user said."),
});

const about = z.object({
  type: z.literal("about"),
  heading: z.string(),
  body: z.string().describe("2 to 4 sentences. Only facts the user gave, plus plain description."),
  points: z.array(z.string()).optional(),
});

const steps = z.object({
  type: z.literal("steps"),
  heading: z.string(),
  items: z.array(titled).describe("A real sequence a customer follows, 2 to 4 steps."),
});

const pricing = z.object({
  type: z.literal("pricing"),
  heading: z.string(),
  intro: z.string().optional(),
  plans: z.array(
    z.object({
      name: z.string(),
      price: z.string(),
      period: z.string().optional().describe("e.g. 'a month', 'per session'"),
      features: z.array(z.string()),
      featured: z.boolean().optional(),
    }),
  ),
});

const faq = z.object({
  type: z.literal("faq"),
  heading: z.string(),
  items: z.array(z.object({ question: z.string(), answer: z.string() })),
});

const contact = z.object({
  type: z.literal("contact"),
  heading: z.string(),
  body: z.string().optional(),
});

const ctaSection = z.object({
  type: z.literal("cta"),
  heading: z.string(),
  body: z.string().optional(),
  primary: cta,
});

export const sectionSchema = z.discriminatedUnion("type", [
  hero,
  offerings,
  highlights,
  about,
  steps,
  pricing,
  faq,
  contact,
  ctaSection,
]);

/*
  The business brief: everything we know about the business, kept up to date
  on every turn and sent back on the next. It is the builder's memory, so a
  detail mentioned once is never lost, however long the chat gets.
*/
export const briefSchema = z.object({
  name: z.string().optional().describe("The business name exactly as the owner wrote it. Leave out if they haven't said."),
  workingName: z
    .string()
    .describe("Name used on the site: the owner's name if given, else a short provisional name from what they sell and where, e.g. 'Mysore Pak House'."),
  category: z.string().describe("What kind of business, in a few words, e.g. 'sweet shop', 'CA firm', 'physics coaching'."),
  city: z.string().optional(),
  area: z.string().optional().describe("Neighbourhood or landmark, e.g. 'Jayanagar 4th Block'."),
  offerings: z
    .array(
      z.object({
        name: z.string(),
        price: z.string().optional().describe("Only a price the owner gave."),
        confirmed: z.boolean().describe("true if the owner named it, false if you suggested it as typical."),
      }),
    )
    .describe("Products or services. Keep everything the owner named."),
  contact: z.object({
    phone: z.string().optional(),
    whatsapp: z.string().optional(),
    email: z.string().optional(),
    address: z.string().optional(),
    hours: z.string().optional(),
  }),
  facts: z.array(z.string()).describe("Things the owner said about the business: quality, history, delivery, audience, anything specific."),
  style: z.array(z.string()).describe("The owner's wishes about look, tone and language, e.g. 'premium', 'darker', 'Hindi headings'."),
  assumptions: z.array(z.string()).describe("Things you assumed and the owner should confirm, e.g. 'working name', 'typical sweets added'."),
  missing: z.array(z.string()).describe("The most useful details still missing, most important first, e.g. 'shop name', 'phone number', 'area'."),
});

export const siteSchema = z.object({
  name: z.string().describe("The brief's workingName."),
  tagline: z.string().describe("Under 8 words, used in the browser tab and footer."),
  city: z.string().optional(),
  language: z.enum(["en", "hi", "both"]),
  theme: z.enum(THEME_IDS),
  contact: z.object({
    phone: z.string().optional().describe("Only a number the user gave. Never invent one."),
    whatsapp: z.string().optional().describe("Only a number the user gave. Use the phone number if they said to order or message on WhatsApp."),
    email: z.string().optional(),
    address: z.string().optional(),
    hours: z.string().optional(),
  }),
  sections: z.array(sectionSchema).describe("Start with a hero. 4 to 7 sections in total. End with contact."),
});

/** What the model returns for both new sites and edits. */
export const generationSchema = z.object({
  reply: z
    .string()
    .describe("Two or three short sentences to the owner: what you built or changed, what you assumed, and the one or two details that would improve the site most."),
  brief: briefSchema,
  site: siteSchema,
  suggestions: z
    .array(z.string())
    .describe("2 or 3 short next steps the owner can tap, in the owner's voice. End with '…' when the owner must finish the sentence, e.g. 'Our shop is called …', 'Our phone number is …', 'Show prices as a menu'."),
});

export type Cta = z.infer<typeof cta>;
export type Section = z.infer<typeof sectionSchema>;
export type SectionType = Section["type"];
export type SiteSpec = z.infer<typeof siteSchema>;
export type Brief = z.infer<typeof briefSchema>;
export type Generation = z.infer<typeof generationSchema>;

type DeepPartialObj<T> = { [K in keyof T]?: DeepPartial<T[K]> };
export type DeepPartial<T> = T extends (infer U)[]
  ? (DeepPartial<U> | undefined)[]
  : T extends object
    ? DeepPartialObj<T>
    : T;
export type PartialSite = DeepPartial<SiteSpec>;
