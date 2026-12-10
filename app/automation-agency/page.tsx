import type { Metadata } from "next";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/jetbrains-mono";
import "@/components/showcase/automation-agency/agency.css";
import { AutomationAgencySite } from "@/components/showcase/automation-agency/site";

export const metadata: Metadata = {
  title: "Loopwright, AI automation studio (example site made with OpenDes)",
  description:
    "An example site: Loopwright, a fictional AI automation studio. Agents and workflows that do the dull work. Made to show what OpenDes can build.",
};

export default function AutomationAgencyPage() {
  return <AutomationAgencySite />;
}
