import type { Metadata } from "next";
import type React from "react";
import { SiteHeader, Pricing, FAQ, CTASection, SiteFooter } from "@/components/marketing";
import { HeroV2 } from "@/components/marketing/hero-v2/hero-v2";
import { FactsStrip } from "@/components/marketing/home/facts-strip";
import { ReviewsStory } from "@/components/marketing/home/reviews-story";
import { PostsStory } from "@/components/marketing/home/posts-story";
import { HoursStory } from "@/components/marketing/home/hours-story";
import { CompareStory } from "@/components/marketing/home/compare-story";

// Hidden preview of the homepage sections below the hero, for the owner to approve.
export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false },
};

export default function PreviewHomePage(): React.ReactElement {
  return (
    <main className="min-h-screen bg-[#020202] text-zinc-300 selection:bg-primary/20 selection:text-orange-200 relative overflow-x-hidden">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 blur-[120px] rounded-full opacity-40" />
      </div>
      <SiteHeader />
      <HeroV2 />
      <FactsStrip />
      <ReviewsStory />
      <PostsStory />
      <HoursStory />
      <CompareStory />
      <Pricing />
      <FAQ />
      <CTASection />
      <SiteFooter />
    </main>
  );
}
