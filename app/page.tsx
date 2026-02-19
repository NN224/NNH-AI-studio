import type React from "react";
import {
  SiteHeader,
  HeroSection,
  LogoTicker,
  StatsSection,
  HowItWorks,
  FeatureGrid,
  Testimonials,
  Pricing,
  FAQ,
  CTASection,
  SiteFooter,
} from "@/components/marketing";

export default function HomePage(): React.ReactElement {
  return (
    <main className="min-h-screen bg-[#020202] text-zinc-300 selection:bg-primary/20 selection:text-orange-200 relative overflow-x-hidden">
      {/* Ambient Background Glows */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 blur-[120px] rounded-full opacity-40" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[400px] bg-blue-900/5 blur-[120px] rounded-full opacity-20" />
      </div>

      {/* Grid Overlay */}
      <div className="fixed inset-0 z-0 bg-grid-pattern opacity-[0.03] pointer-events-none" />

      {/* Navigation */}
      <SiteHeader />

      {/* Main Content */}
      <HeroSection />
      <LogoTicker />
      <StatsSection />
      <HowItWorks />
      <FeatureGrid />
      <Testimonials />
      <Pricing />
      <FAQ />
      <CTASection />

      {/* Footer */}
      <SiteFooter />
    </main>
  );
}
