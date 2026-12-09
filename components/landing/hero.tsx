import { HeroDemo } from "./hero-demo";
import { WaitlistForm } from "./waitlist-form";

export function Hero() {
  return (
    <section id="top" className="grid lg:grid-cols-12">
      <div className="px-6 py-14 sm:py-20 lg:col-span-7 lg:py-24 lg:pl-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] lg:pr-14">
        <h1 className="font-display text-[clamp(3.6rem,9vw,7.4rem)]">
          Your business website, from one message.
        </h1>
        <p className="mt-7 max-w-[34ch] text-[1.35rem] leading-snug">
          Tell OpenDes what you sell and where you are. It builds a fast site in
          Hindi or English. You pay once, from ₹499.
        </p>
        <div id="waitlist" className="mt-9">
          <WaitlistForm id="hero" />
        </div>
        <p className="mt-10 max-w-[44ch] text-muted-foreground">
          For shops, clinics, classes, freelancers and first-time founders.
        </p>
      </div>
      <div className="relative flex items-center justify-center overflow-hidden bg-neel px-6 py-12 lg:col-span-5 lg:items-start lg:py-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 [background-image:radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_72%)]"
        />
        <HeroDemo />
      </div>
    </section>
  );
}
