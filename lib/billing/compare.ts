/*
  What other AI builders charge, for the comparison on the landing page.
  Facts only, from each company's own pricing page, monthly billing in US
  dollars. Check and update CHECKED_ON when they change prices.

  Sources (checked 10 December 2026):
  - https://lovable.dev/pricing : Pro $25/month with 100 credits, custom
    domains and badge removal on Pro; free plan 5 credits a day up to 30 a
    month; monthly credits expire two months after they're issued.
  - https://v0.app/pricing : Plus $30 per user per month with $30 of
    credits; free plan 7 messages a day; deploys to Vercel, whose free
    Hobby plan is for non-commercial use only.
*/

export const CHECKED_ON = "10 December 2026";

export type Competitor = {
  name: string;
  /** Cheapest monthly plan that lets a business use its own domain, in USD. */
  monthlyUsd: number;
  monthlyNote: string;
  firstSite: string;
  ownDomain: string;
  credits: string;
  madeFor: string;
  /** Year one on your own domain, in USD, plan only. */
  yearUsd: number;
  yearNote: string;
  source: string;
};

export const COMPETITORS: Competitor[] = [
  {
    name: "Lovable",
    monthlyUsd: 25,
    monthlyNote: "Pro plan, per month",
    firstSite: "Free plan: 5 credits a day, up to 30 a month",
    ownDomain: "Needs the Pro plan",
    credits: "Monthly credits expire after two months",
    madeFor: "Apps and prototypes for builders",
    yearUsd: 300,
    yearNote: "Pro for 12 months",
    source: "lovable.dev/pricing",
  },
  {
    name: "v0",
    monthlyUsd: 30,
    monthlyNote: "Plus plan, per user per month",
    firstSite: "Free plan: 7 messages a day",
    ownDomain: "Hosted on Vercel; business use needs a paid Vercel plan",
    credits: "Monthly credits included with the plan",
    madeFor: "Interfaces for developers on Vercel",
    yearUsd: 360,
    yearNote: "Plus for 12 months, before hosting",
    source: "v0.app/pricing",
  },
];
