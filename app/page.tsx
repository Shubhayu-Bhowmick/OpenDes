import { Hero } from "@/components/landing/hero";
import { SiteHeader } from "@/components/landing/site-header";
import {
  Faq,
  FinalCta,
  Features,
  HowItWorks,
  RateList,
  SiteFooter,
} from "@/components/landing/sections";

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <Hero />
        <Features />
        <HowItWorks />
        <RateList />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
