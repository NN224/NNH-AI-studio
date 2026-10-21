import type { Metadata } from "next";
import type React from "react";
import {
  SiteHeader,
  StatsSection,
  HowItWorks,
  FeatureGrid,
  Pricing,
  FAQ,
  CTASection,
  SiteFooter,
} from "@/components/marketing";
import { HeroV2 } from "@/components/marketing/hero-v2/hero-v2";

export const metadata: Metadata = {
  title: "Preview | NNH AI Studio",
  robots: {
    index: false,
    follow: false,
  },
};

export default function PreviewHomePage(): React.ReactElement {
  return (
    <main className="min-h-screen bg-[#09090b] text-zinc-300 selection:bg-primary/20 selection:text-orange-200 relative overflow-x-hidden">
      {/* Ambient Background Glows */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 blur-[120px] rounded-full opacity-30" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[400px] bg-blue-900/5 blur-[120px] rounded-full opacity-20" />
      </div>

      {/* Grid Overlay */}
      <div className="fixed inset-0 z-0 bg-grid-pattern opacity-[0.03] pointer-events-none" />

      {/* Navigation */}
      <SiteHeader />

      {/* Hero V2 */}
      <HeroV2 />

      {/* Marketing sections matching homepage */}
      <StatsSection />
      <HowItWorks />
      <FeatureGrid />
      <Pricing />
      <FAQ />
      <CTASection />

      {/* Footer */}
      <SiteFooter />
    </main>
  );
}
