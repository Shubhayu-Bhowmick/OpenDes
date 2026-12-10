/*
  Finished example sites that live inside OpenDes and open in a new tab.
  Each one replaces a placeholder card in the landing page gallery.
*/
export type Showcase = {
  id: string;
  name: string;
  kind: string;
  href: string;
  image: string;
  imageAlt: string;
  tint: string;
};

export const SHOWCASE: Showcase[] = [
  {
    id: "automation-agency",
    name: "Loopwright",
    kind: "AI automation studio",
    href: "/automation-agency",
    image: "/examples/automation-agency.webp",
    imageAlt: "Loopwright's home page: a huge three-line headline, WORK THAT RUNS ITSELF, with RUNS in orange and a lime sticker that says NOT A CHATBOT",
    tint: "#EE6A35",
  },
  {
    id: "design-agency",
    name: "Bindu",
    kind: "Design studio",
    href: "/design-agency",
    image: "/examples/design-agency.webp",
    imageAlt: "Bindu's home page: colour-block navigation, the headline DESIGN THAT STICKS, clay spheres and floating work cards with yellow tags",
    tint: "#D8CFFF",
  },
  {
    id: "law-firm",
    name: "Ashlar & Partners",
    kind: "Law firm",
    href: "/law-firm",
    image: "/examples/law-firm.webp",
    imageAlt: "Ashlar & Partners' home page: a calm three-line statement in large type on dark grey, with a lime outlined What we do button",
    tint: "#C6E73C",
  },
];
