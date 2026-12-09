import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Builder, BuilderSkeleton } from "@/components/builder/builder";
import { modelFor } from "@/lib/llm/models";
import { readOwnerId } from "@/lib/owner";
import { sites } from "@/lib/store/sites";

export const metadata: Metadata = {
  title: "Builder | OpenDes",
  robots: { index: false, follow: false },
};

async function BuilderLoader({ params }: { params: PageProps<"/build/[id]">["params"] }) {
  const { id } = await params;
  const store = sites();
  const [owner, site] = await Promise.all([readOwnerId(), store.getSite(id)]);
  if (!site || !owner || site.ownerId !== owner) notFound();
  const messages = await store.getMessages(id);

  return (
    <Builder
      initial={{
        id: site.id,
        slug: site.slug,
        spec: site.spec,
        messages,
        published: site.publishedSpec !== null,
        unpublishedChanges:
          site.publishedSpec !== null && JSON.stringify(site.publishedSpec) !== JSON.stringify(site.spec),
        demo: modelFor("generate") === null,
      }}
    />
  );
}

export default function BuildPage({ params }: PageProps<"/build/[id]">) {
  return (
    <Suspense fallback={<BuilderSkeleton />}>
      <BuilderLoader params={params} />
    </Suspense>
  );
}
