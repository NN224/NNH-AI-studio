import type { Metadata } from "next";
import type React from "react";
import { getLocale } from "next-intl/server";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { getSeoChecklistUiCopy } from "@/lib/seo-checklist-ui";
import { SeoChecklistClient } from "./seo-checklist-client";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const copy = getSeoChecklistUiCopy(locale === "ar" ? "ar" : "en");

  return {
    title: copy.metadata.title,
    description: copy.metadata.description,
    keywords: [...copy.metadata.keywords],
    alternates: {
      canonical: "https://nnh.ae/tools/seo-checklist",
      languages: {
        en: "https://nnh.ae/tools/seo-checklist",
        ar: "https://nnh.ae/ar/tools/seo-checklist",
        "x-default": "https://nnh.ae/tools/seo-checklist",
      },
    },
    openGraph: {
      title: copy.metadata.openGraphTitle,
      description: copy.metadata.openGraphDescription,
      url: "https://nnh.ae/tools/seo-checklist",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: copy.metadata.twitterTitle,
      description: copy.metadata.twitterDescription,
    },
  };
}

export default async function SeoChecklistPage(): Promise<React.ReactElement> {
  const locale = await getLocale();
  const copy = getSeoChecklistUiCopy(locale === "ar" ? "ar" : "en");
  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: copy.metadata.schemaName,
    description: copy.metadata.schemaDescription,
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
