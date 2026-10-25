import type { Metadata } from "next";
import type React from "react";
import { ContentCalendar } from "./_components/content-calendar";
import { HowYoureDoing } from "./_components/how-youre-doing";
import { NeedsYouQueue } from "./_components/needs-you-queue";
import { OverviewHeader } from "./_components/overview-header";
import { SearchTermsCard } from "./_components/search-terms-card";

// Owner preview: static prototype of the new location Overview. Sample data only.
export const metadata: Metadata = {
  title: "Overview prototype",
  robots: { index: false, follow: false },
};

export default function OverviewPrototypePage(): React.ReactElement {
  return (
    <main dir="ltr" className="min-h-screen bg-background text-foreground">
      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-10">
        <OverviewHeader />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <NeedsYouQueue />
          </div>
          <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
            <HowYoureDoing />
            <SearchTermsCard />
          </aside>
        </div>
        <ContentCalendar />
      </div>
    </main>
  );
}
