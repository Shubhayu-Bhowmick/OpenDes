import { Hero } from "@/components/landing/hero";
import { Nav } from "@/components/landing/nav";
import { betaMode } from "@/lib/llm/models";
import { authEnabled } from "@/lib/auth/session";
import {
  ExamplesPanel,
  Features,
  FinalCta,
  HowItWorks,
  PriceQuestion,
  Questions,
  Community,
  Rates,
  SiteFooter,
} from "@/components/landing/sections";

export default function Home() {
  // Set at build time: OPENDES_BETA=1 lets visitors build straight away.
  const beta = betaMode();
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-bg"
      >
        Skip to content
      </a>
      <Nav beta={beta} signIn={beta && authEnabled()} />
      <main id="main">
        <Hero beta={beta} />
        <ExamplesPanel />
        <HowItWorks />
        <Features />
        <PriceQuestion />
        <Rates />
        <Questions beta={beta} />
        {beta ? <Community /> : null}
        <FinalCta beta={beta} />
      </main>
      <SiteFooter beta={beta} />
    </>
  );
}
