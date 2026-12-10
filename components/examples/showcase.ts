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
];
