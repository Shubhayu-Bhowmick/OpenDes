/*
  Curated themes. The AI picks one by id; it never invents colours or fonts.
  That is what keeps every generated site good-looking.
*/

export type Theme = {
  id: string;
  label: string;
  /** Shown to the model so it can choose. */
  mood: string;
  colors: {
    bg: string;
    surface: string;
    ink: string;
    muted: string;
    primary: string;
    onPrimary: string;
    accent: string;
    onAccent: string;
    line: string;
  };
  display: {
    family: string;
    weight: number;
    stretch?: string;
    tracking: string;
    leading: number;
  };
  body: string;
  radius: number;
  motif: "jaali" | "grid" | "graph" | "rings" | "arches" | "stripes" | "glow" | "waves";
};

const DEVANAGARI_SANS = '"Noto Sans Devanagari Variable"';
const sans = (latin: string) => `${latin}, ${DEVANAGARI_SANS}, ui-sans-serif, system-ui, sans-serif`;

export const THEMES = {
  mithai: {
    id: "mithai",
    label: "Mithai",
    mood: "Warm, festive, traditional. Sweet shops, restaurants, caterers, gift and puja shops, wedding services.",
    colors: {
      bg: "#FFF6E6",
      surface: "#FFFFFF",
      ink: "#3A1A0C",
      muted: "#7A5A48",
      primary: "#7A1E1E",
      onPrimary: "#FFE9B8",
      accent: "#F2A541",
      onAccent: "#3A1A0C",
      line: "rgba(58,26,12,0.14)",
    },
    display: { family: '"Fraunces Variable", "Yatra One", serif', weight: 650, tracking: "-0.02em", leading: 1.08 },
    body: sans('"Manrope Variable"'),
    radius: 18,
    motif: "jaali",
  },
  ledger: {
    id: "ledger",
    label: "Ledger",
    mood: "Calm, trustworthy, professional. Chartered accountants, lawyers, consultants, insurance and finance.",
    colors: {
      bg: "#F5F6F8",
      surface: "#FFFFFF",
      ink: "#13243B",
      muted: "#5A6576",
      primary: "#13243B",
      onPrimary: "#FFFFFF",
      accent: "#B8925A",
      onAccent: "#13243B",
      line: "rgba(19,36,59,0.13)",
    },
    display: { family: '"Source Serif 4 Variable", "Tiro Devanagari Hindi", Georgia, serif', weight: 600, tracking: "-0.015em", leading: 1.12 },
    body: sans('"Manrope Variable"'),
    radius: 8,
    motif: "grid",
  },
  chalk: {
    id: "chalk",
    label: "Chalk",
    mood: "Energetic, clear, young. Coaching classes, tuition, schools, courses, sports academies.",
    colors: {
      bg: "#FFFFFF",
      surface: "#F1F7F3",
      ink: "#0B1B14",
      muted: "#4E5F57",
      primary: "#0E7C4A",
      onPrimary: "#FFFFFF",
      accent: "#FFE45E",
      onAccent: "#0B1B14",
      line: "rgba(11,27,20,0.12)",
    },
    display: { family: '"Bricolage Grotesque Variable", "Noto Sans Devanagari Variable", sans-serif', weight: 800, stretch: "75%", tracking: "-0.01em", leading: 0.98 },
    body: sans('"Bricolage Grotesque Variable"'),
    radius: 14,
    motif: "graph",
  },
  clinic: {
    id: "clinic",
    label: "Clinic",
    mood: "Clean, gentle, reassuring. Doctors, dentists, physiotherapy, diagnostic labs, pharmacies, vets.",
    colors: {
      bg: "#F4F9F8",
      surface: "#FFFFFF",
      ink: "#0F2A2E",
      muted: "#52676A",
      primary: "#0F766E",
      onPrimary: "#FFFFFF",
      accent: "#CDEEE8",
      onAccent: "#0F2A2E",
      line: "rgba(15,42,46,0.12)",
    },
    display: { family: '"Manrope Variable", "Noto Sans Devanagari Variable", sans-serif', weight: 750, tracking: "-0.035em", leading: 1.05 },
    body: sans('"Manrope Variable"'),
    radius: 20,
    motif: "rings",
  },
  studio: {
    id: "studio",
    label: "Studio",
    mood: "Elegant, soft, personal. Salons, beauty parlours, boutiques, tailors, makeup artists, florists, photographers for weddings.",
    colors: {
      bg: "#FBF4F1",
      surface: "#FFFFFF",
      ink: "#2B1A20",
      muted: "#7A6068",
      primary: "#9E3F58",
      onPrimary: "#FFFFFF",
      accent: "#EBC9BD",
      onAccent: "#2B1A20",
      line: "rgba(43,26,32,0.12)",
    },
    display: { family: '"Fraunces Variable", "Tiro Devanagari Hindi", serif', weight: 420, tracking: "-0.025em", leading: 1.04 },
    body: sans('"Manrope Variable"'),
    radius: 22,
    motif: "arches",
  },
  bazaar: {
    id: "bazaar",
    label: "Bazaar",
    mood: "Bold, bright, loud. Retail shops, electronics, mobile repair, hardware, street food, local delivery.",
    colors: {
      bg: "#FFFBEA",
      surface: "#FFFFFF",
      ink: "#15120A",
      muted: "#5D5640",
      primary: "#E23D28",
      onPrimary: "#FFFFFF",
      accent: "#FFD23F",
      onAccent: "#15120A",
      line: "rgba(21,18,10,0.14)",
    },
    display: { family: '"Bricolage Grotesque Variable", "Noto Sans Devanagari Variable", sans-serif', weight: 800, stretch: "85%", tracking: "-0.02em", leading: 0.98 },
    body: sans('"Bricolage Grotesque Variable"'),
    radius: 10,
    motif: "stripes",
  },
  dusk: {
    id: "dusk",
    label: "Dusk",
    mood: "Modern, dark, premium. Startups, agencies, gyms, cafés and bars, studios, creators, tech services.",
    colors: {
      bg: "#0E0F14",
      surface: "#171922",
      ink: "#F2F2F5",
      muted: "#A3A6B3",
      primary: "#F5B700",
      onPrimary: "#14120A",
      accent: "#6E7BFF",
      onAccent: "#FFFFFF",
      line: "rgba(255,255,255,0.1)",
    },
    display: { family: '"Bricolage Grotesque Variable", "Noto Sans Devanagari Variable", sans-serif', weight: 650, tracking: "-0.035em", leading: 1.0 },
    body: sans('"Bricolage Grotesque Variable"'),
    radius: 16,
    motif: "glow",
  },
  mitti: {
    id: "mitti",
    label: "Mitti",
    mood: "Earthy, natural, handmade. Organic food, farms, pottery, yoga, ayurveda, homestays, handicrafts.",
    colors: {
      bg: "#F6F1E7",
      surface: "#FFFDF8",
      ink: "#2C2418",
      muted: "#6E6352",
      primary: "#5B6B3A",
      onPrimary: "#FFFFFF",
      accent: "#C8763C",
      onAccent: "#FFFFFF",
      line: "rgba(44,36,24,0.13)",
    },
    display: { family: '"Fraunces Variable", "Tiro Devanagari Hindi", serif', weight: 560, tracking: "-0.02em", leading: 1.06 },
    body: sans('"Manrope Variable"'),
    radius: 14,
    motif: "waves",
  },
} satisfies Record<string, Theme>;

export type ThemeId = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as [ThemeId, ...ThemeId[]];

export function getTheme(id: unknown): Theme {
  return (typeof id === "string" && id in THEMES ? THEMES[id as ThemeId] : THEMES.dusk) as Theme;
}
