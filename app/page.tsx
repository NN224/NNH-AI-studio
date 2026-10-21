import type { Metadata } from "next";
import type React from "react";
import {
  SiteHeader,
  HeroSection,
  StatsSection,
  HowItWorks,
  FeatureGrid,
  Pricing,
  FAQ,
  CTASection,
  SiteFooter,
} from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";

export const metadata: Metadata = {
  alternates: {
    canonical: "https://nnh.ae",
    languages: {
      en: "https://nnh.ae",
      ar: "https://nnh.ae/ar",
      "x-default": "https://nnh.ae",
    },
  },
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "NNH AI Studio",
  url: "https://nnh.ae",
};

const softwareSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "NNH AI Studio",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: [
    {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      name: "Free",
      description: "1 location, 15 AI replies per month",
    },
    {
      "@type": "Offer",
      price: "19",
      priceCurrency: "USD",
      name: "Pro",
      description: "First location $19/mo, $12 each extra location",
    },
  ],
  description:
    "Google Business Profile management for UAE venues. AI review replies in Arabic and English, Google posts, and profile updates.",
};

export default function HomePage(): React.ReactElement {
  return (
    <main className="min-h-screen bg-[#020202] text-zinc-300 selection:bg-primary/20 selection:text-orange-200 relative overflow-x-hidden">
      <JsonLd data={websiteSchema} />
      <JsonLd data={softwareSchema} />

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
