import type { Metadata } from "next";
import type React from "react";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { SeoChecklistClient } from "./seo-checklist-client";

export const metadata: Metadata = {
  title: "Free Local SEO Checklist 2026 | NNH AI Studio",
  description:
    "Interactive local SEO checklist with 50+ items. Track your progress across GBP optimization, on-page SEO, technical SEO, reviews, citations, and content.",
  keywords: [
    "local SEO checklist",
    "local SEO audit",
    "google business profile checklist",
    "local search optimization",
    "SEO checklist 2026",
    "local SEO guide",
  ],
  alternates: {
    canonical: "https://nnh.ae/tools/seo-checklist",
    languages: {
      en: "https://nnh.ae/tools/seo-checklist",
      ar: "https://nnh.ae/ar/tools/seo-checklist",
      "x-default": "https://nnh.ae/tools/seo-checklist",
    },
  },
  openGraph: {
    title: "Free Local SEO Checklist 2026 | NNH AI Studio",
    description:
      "Interactive local SEO checklist with 50+ items. Track your progress across 6 categories.",
    url: "https://nnh.ae/tools/seo-checklist",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Local SEO Checklist 2026",
    description:
      "Interactive local SEO checklist with 50+ items. Track and export your progress.",
  },
};

const webAppSchema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Local SEO Checklist 2026",
  description:
    "Free interactive local SEO checklist with 50+ items across 6 categories. Track your progress, get how-to guides, and export as PDF.",
  url: "https://nnh.ae/tools/seo-checklist",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  publisher: {
    "@type": "Organization",
    name: "NNH AI Studio",
    url: "https://nnh.ae",
  },
};

export default function SeoChecklistPage(): React.ReactElement {
  return (
    <main className="min-h-screen bg-[#020202] text-zinc-300 selection:bg-primary/20 selection:text-orange-200 relative overflow-x-hidden">
      <JsonLd data={webAppSchema} />

      {/* Ambient Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 blur-[120px] rounded-full opacity-40" />
        <div className="absolute bottom-[20%] right-0 w-[600px] h-[400px] bg-blue-900/5 blur-[120px] rounded-full opacity-20" />
      </div>
      <div className="fixed inset-0 z-0 bg-grid-pattern opacity-[0.03] pointer-events-none" />

      <SiteHeader />

      <div className="relative z-10">
        <SeoChecklistClient />
      </div>

      <SiteFooter />
    </main>
  );
}
