import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { SiteRenderer } from "@/components/sections/site-renderer";
import { sites } from "@/lib/store/sites";

/* A published site. Cached until the owner publishes again (see publishSite). */

async function getPublished(slug: string) {
  "use cache";
  cacheTag(`site:${slug}`);
  cacheLife("max");
  return sites().getPublished(slug);
}

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const spec = await getPublished(slug);
  if (!spec) return { title: "Site not found" };
  const hero = spec.sections.find((s) => s.type === "hero");
  const description = hero && hero.type === "hero" ? hero.subheading : spec.tagline;
  return {
    title: `${spec.name}${spec.city ? `, ${spec.city}` : ""}`,
    description,
    openGraph: { title: spec.name, description, type: "website", locale: spec.language === "hi" ? "hi_IN" : "en_IN" },
  };
}

async function Published({ params }: { params: PageProps<"/s/[slug]">["params"] }) {
  const { slug } = await params;
  const spec = await getPublished(slug);
  if (!spec) notFound();
  return <SiteRenderer spec={spec} mode="live" />;
}

export default function PublishedSitePage({ params }: PageProps<"/s/[slug]">) {
  return (
    <Suspense fallback={null}>
      <Published params={params} />
    </Suspense>
  );
}
