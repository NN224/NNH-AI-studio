import type React from "react";
import type { Metadata } from "next";
import { Suspense } from "react";
// shortcut: owner prototype of the merged Profile tab (docs/decisions/2026-10-24-dashboard-tabs-merge.md).
// It renders the four existing tabs' pages so the owner judges the layout on real data; once approved,
// the merge brief moves their loaders and sections here properly and this route replaces /profile.
import ProfilePage from "../profile/page";
import AttributesPage from "../attributes/page";
import MediaPage from "../media/page";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/card";
import { AuditSideColumn } from "./_components/audit-side-column";
import { CollapsibleSection } from "./_components/collapsible-section";
import { SectionNav } from "./_components/section-nav";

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
  const t = await getTranslations("location_layout");
  const sections = [
    { id: "info", label: t("tab_profile") },
    { id: "attributes", label: t("tab_attributes") },
    { id: "photos", label: t("tab_media") },
  ];
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6 [&_.max-w-5xl]:max-w-none [&_.max-w-7xl]:max-w-none [&_.p-6.mx-auto]:p-0">
          <CollapsibleSection id="info">
            <ProfilePage params={params} />
          </CollapsibleSection>
          <CollapsibleSection id="attributes" previewHeight={520}>
            <AttributesPage params={params} />
          </CollapsibleSection>
          <CollapsibleSection id="photos" previewHeight={460}>
            <MediaPage params={params} />
          </CollapsibleSection>
        </div>
        {/* Sticky for the whole page: where you are, how complete the profile is, what to fix */}
        <aside className="order-first space-y-4 lg:order-none lg:sticky lg:top-6 lg:self-start">
          <Card size="compact" className="hidden p-2 lg:flex">
            <SectionNav sections={sections} />
          </Card>
          <Suspense fallback={null}>
            <AuditSideColumn locationId={id} />
          </Suspense>
        </aside>
      </div>
    </div>
  );
}
