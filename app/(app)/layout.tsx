import type { Metadata } from "next";
import { Suspense } from "react";
import { Sidebar } from "@/components/app/sidebar";
import { Account, AccountSkeleton } from "@/components/auth/account";
import { BuilderGate } from "@/components/auth/builder-gate";
import { betaMode } from "@/lib/llm/models";

export const metadata: Metadata = {
  title: "OpenDes",
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100svh] bg-bg">
      <Suspense fallback={null}>
        <BuilderGate />
      </Suspense>
      <Sidebar
        beta={betaMode()}
        account={
          <Suspense fallback={<AccountSkeleton />}>
            <Account />
          </Suspense>
        }
      />
      <main className="relative min-w-0 flex-1 pt-14 lg:py-2 lg:pr-2 lg:pt-2">
        <div className="relative min-h-full overflow-hidden lg:min-h-[calc(100svh-1rem)] lg:rounded-[24px] lg:border lg:border-line">
          {children}
        </div>
      </main>
    </div>
  );
}
