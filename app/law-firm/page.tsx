import type { Metadata } from "next";
import "@fontsource-variable/instrument-sans/wdth.css";
import "@/components/showcase/law-firm/ashlar.css";
import { LawFirmSite } from "@/components/showcase/law-firm/site";

export const metadata: Metadata = {
  title: "Ashlar & Partners, law firm (example site made with OpenDes)",
  description:
    "An example site: Ashlar & Partners, a fictional Indian law firm in Mumbai, New Delhi and Bengaluru. Made to show what OpenDes can build.",
};

export default function LawFirmPage() {
  return <LawFirmSite />;
}
