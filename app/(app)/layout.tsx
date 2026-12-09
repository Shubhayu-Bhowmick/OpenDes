import type { Metadata } from "next";
import { Sidebar } from "@/components/app/sidebar";

export const metadata: Metadata = {
  title: "OpenDes",
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100svh] bg-bg">
      <Sidebar />
      <main className="relative min-w-0 flex-1 pt-14 lg:py-2 lg:pr-2 lg:pt-2">
        <div className="relative min-h-full overflow-hidden lg:min-h-[calc(100svh-1rem)] lg:rounded-[24px] lg:border lg:border-line">
          {children}
        </div>
      </main>
    </div>
  );
}
