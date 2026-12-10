import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { authEnabled, currentUser } from "@/lib/auth/session";
import { canBuild } from "@/lib/auth/access";
import { Builder, BuilderSkeleton } from "@/components/builder/builder";
import { getBillingState } from "@/app/actions/billing";
import { modelFor } from "@/lib/llm/models";
import { readOwnerId } from "@/lib/owner";
import { sites } from "@/lib/store/sites";

export const metadata: Metadata = {
  title: "Builder | OpenDes",
  robots: { index: false, follow: false },
};

async function BuilderLoader({
  params,
  searchParams,
}: {
  params: PageProps<"/build/[id]">["params"];
  searchParams: PageProps<"/build/[id]">["searchParams"];
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const payment = typeof query.payment === "string" ? query.payment : null;
  const store = sites();
  const [owner, site] = await Promise.all([readOwnerId(), store.getSite(id)]);
  // A session that ran out since the last visit: sign in again, then come back.
  if (!owner && authEnabled()) redirect(`/sign-in?next=${encodeURIComponent(`/build/${id}`)}`);
  if (!canBuild(await currentUser())) redirect("/not-yet");
  if (!site || !owner || site.ownerId !== owner) notFound();
  const [messages, billing] = await Promise.all([store.getMessages(id), getBillingState()]);

  return (
    <Builder
      initial={{
        id: site.id,
        slug: site.slug,
        html: site.html,
        messages,
        published: site.publishedHtml !== null,
        unpublishedChanges: site.publishedHtml !== null && site.publishedHtml !== site.html,
        demo: modelFor("generate") === null,
        billing,
        payment,
      }}
    />
  );
}

export default function BuildPage({ params, searchParams }: PageProps<"/build/[id]">) {
  return (
    <Suspense fallback={<BuilderSkeleton />}>
      <BuilderLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
