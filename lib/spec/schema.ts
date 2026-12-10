import { z } from "zod";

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

export type Brief = z.infer<typeof briefSchema>;
