import { CaSite, ClassesSite, SweetsSite } from "./mock-sites";

/* Imaginary businesses used for the example gallery and prompt chips. */
export const EXAMPLES = [
  {
    id: "sweets",
    name: "Sharma Sweets",
    kind: "Sweet shop",
    city: "Indore",
    chip: "Sweet shop in Indore",
    prompt:
      "Sharma Sweets, Indore. Mithai and namkeen made fresh every morning. Orders on WhatsApp. Hindi and English.",
    tint: "#FF7A2F",
    Site: SweetsSite,
  },
  {
    id: "ca",
    name: "Mehta & Rao",
    kind: "CA firm",
    city: "Pune",
    chip: "CA firm in Pune",
    prompt:
      "Mehta & Rao, chartered accountants in Pune. GST and income tax filing for small businesses. Clients book a 20-minute call.",
    tint: "#4A58FF",
    Site: CaSite,
  },
  {
    id: "classes",
    name: "Aarav Physics",
    kind: "Coaching classes",
    city: "Lucknow",
    chip: "Physics coaching in Lucknow",
    prompt:
      "Aarav Physics Classes, Lucknow. Class 11 and 12, small batches, weekly tests. Parents book a free demo class.",
    tint: "#3FAE68",
    Site: ClassesSite,
  },
] as const;

export type Example = (typeof EXAMPLES)[number];

export const CHIPS = [
  ...EXAMPLES.map(({ chip, prompt }) => ({ chip, prompt })),
  {
    chip: "Salon in Jaipur",
    prompt:
      "Glow Studio, a salon in Malviya Nagar, Jaipur. Haircuts, facials and bridal makeup. Bookings on WhatsApp.",
  },
];
