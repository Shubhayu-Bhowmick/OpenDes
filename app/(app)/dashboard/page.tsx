import { Suspense, type CSSProperties } from "react";
import { redirect } from "next/navigation";
import { authEnabled } from "@/lib/auth/session";
import { readOwnerId } from "@/lib/owner";
import { sites } from "@/lib/store/sites";
import { Subah } from "@/components/ambient/subah";
import { Composer } from "@/components/composer/composer";
import { PromptChips } from "@/components/examples/prompt-chips";
import { HomePanel } from "@/components/app/home-panel";

const d = (n: number) => ({ "--d": n }) as CSSProperties;

async function MySites() {
  const owner = await readOwnerId();
  // The cookie was there (so the proxy let it through) but the session has ended.
  if (!owner && authEnabled()) redirect("/sign-in?next=/dashboard");
  let list: { id: string; name: string; theme: string | null; live: boolean }[] = [];
  if (owner) {
    try {
      list = (await sites().listSites(owner)).map((s) => ({
        id: s.id,
        name: s.name,
        theme: null,
        live: s.publishedAt !== null,
      }));
    } catch (error) {
      console.error("dashboard: could not list sites", error instanceof Error ? error.message : error);
    }
  }
  return <HomePanel sites={list} />;
}

export default function Dashboard() {
  return (
    <>
      <section className="relative isolate flex min-h-[78svh] flex-col items-center px-5 pb-40 pt-24 sm:pt-32">
        <Subah />
        <div className="relative z-10 flex w-full max-w-[720px] flex-col items-center text-center">
          <h1 style={d(0)} className="rise font-display text-[clamp(2.1rem,4.6vw,3.4rem)]">
            What are we building today?
          </h1>
          <div style={d(1)} className="rise mt-9 w-full">
            <Composer variant="app" />
          </div>
          <div style={d(2)} className="rise mt-5">
            <PromptChips />
          </div>
        </div>
      </section>
      <Suspense fallback={<HomePanel sites={null} />}>
        <MySites />
      </Suspense>
    </>
  );
}
