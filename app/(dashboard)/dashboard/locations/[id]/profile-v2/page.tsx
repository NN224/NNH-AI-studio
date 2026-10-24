import type React from "react";
import type { Metadata } from "next";
import { Suspense } from "react";
// shortcut: owner prototype of the merged Profile tab (docs/decisions/2026-10-24-dashboard-tabs-merge.md).
// It renders the four existing tabs' pages so the owner judges the layout on real data; once approved,
// the merge brief moves their loaders and sections here properly and this route replaces /profile.
import ProfilePage from "../profile/page";
import AttributesPage from "../attributes/page";
import MediaPage from "../media/page";
import { AuditSideColumn } from "./_components/audit-side-column";

export const metadata: Metadata = {
  title: "Profile (merged preview) | NNH AI Studio",
  robots: { index: false, follow: false },
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ProfileMergedPreviewPage({
  params,
}: PageProps): Promise<React.JSX.Element> {
  const { id } = await params;
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6 [&_.max-w-5xl]:max-w-none [&_.max-w-7xl]:max-w-none">
          <section id="info" className="scroll-mt-24">
            <ProfilePage params={params} />
          </section>
          <section
            id="attributes"
            className="scroll-mt-24 border-t border-border pt-6"
          >
            <AttributesPage params={params} />
          </section>
          <section
            id="photos"
            className="scroll-mt-24 border-t border-border pt-6"
          >
            <MediaPage params={params} />
          </section>
        </div>
        <aside className="order-first lg:order-none lg:sticky lg:top-6 lg:self-start">
          <Suspense fallback={null}>
            <AuditSideColumn locationId={id} />
          </Suspense>
        </aside>
      </div>
    </div>
  );
}
