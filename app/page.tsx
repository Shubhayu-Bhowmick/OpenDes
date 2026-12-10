import { Hero } from "@/components/landing/hero";
import { Nav } from "@/components/landing/nav";
import {
  ExamplesPanel,
  Features,
  FinalCta,
  HowItWorks,
  PriceQuestion,
  Questions,
  Rates,
  SiteFooter,
} from "@/components/landing/sections";

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-bg"
      >
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <ExamplesPanel />
        <HowItWorks />
        <Features />
        <PriceQuestion />
        <Rates />
        <Questions />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
