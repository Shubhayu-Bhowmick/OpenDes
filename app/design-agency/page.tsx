import type { Metadata } from "next";
import "@fontsource-variable/outfit";
import "@/components/showcase/design-agency/bindu.css";
import { DesignAgencySite } from "@/components/showcase/design-agency/site";

export const metadata: Metadata = {
  title: "Bindu, design studio in Bengaluru (example site made with OpenDes)",
  description:
    "An example site: Bindu, a fictional design studio making brands, motion and websites. Made to show what OpenDes can build.",
};

export default function DesignAgencyPage() {
  return <DesignAgencySite />;
}
