"use client";

import Image from "next/image";
import { m } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import type { Showcase } from "./showcase";

/** A finished example site: a browser-framed preview that opens the real page. */
export function LiveCard({ site, index }: { site: Showcase; index: number }) {
  return (
    <m.article
      initial={{ opacity: 0, y: 28, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: index * 0.08 }}
      className="group relative rounded-[26px] border border-line bg-surface-2 p-2 transition-colors duration-500 hover:border-line-strong"
    >
      <div
        className="relative h-[300px] overflow-hidden rounded-[20px]"
        style={{ background: `radial-gradient(90% 75% at 50% 105%, ${site.tint}66 0%, transparent 70%), #0d0e14` }}
      >
        <div className="grain" />
        <div className="absolute inset-x-5 top-10 overflow-hidden rounded-[12px] bg-[#05060a] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/10 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-2.5 sm:inset-x-6">
          <div className="flex h-6 items-center gap-1.5 border-b border-white/10 px-3" aria-hidden="true">
            <span className="size-1.5 rounded-full bg-white/20" />
            <span className="size-1.5 rounded-full bg-white/20" />
            <span className="size-1.5 rounded-full bg-white/20" />
            <span className="mx-auto truncate text-[10px] text-white/40">opendes{site.href}</span>
          </div>
          <Image
            src={site.image}
            alt={site.imageAlt}
            width={1200}
            height={750}
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 90vw"
            className="block h-auto w-full"
          />
        </div>
        <span className="absolute left-4 top-3 rounded-full bg-[#dcff50] px-2 py-0.5 text-[11px] font-semibold text-[#0e1015]">
          Live site
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-4">
        <div className="min-w-0">
          <h3 className="truncate text-[17px] font-semibold tracking-[-0.01em]">
            <a href={site.href} target="_blank" rel="noopener" className="after:absolute after:inset-0 after:rounded-[26px]">
              {site.name}
            </a>
          </h3>
          <p className="text-[14px] text-fg-muted">{site.kind}</p>
        </div>
        <span className="flex shrink-0 items-center gap-1 rounded-full border border-line-strong px-3.5 py-1.5 text-[14px] font-medium text-fg transition-colors duration-300 group-hover:bg-surface-3">
          Open site
          <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </m.article>
  );
}
