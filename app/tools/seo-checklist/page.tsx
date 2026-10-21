import type { Metadata } from "next";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { getSeoChecklistUiCopy } from "@/lib/seo-checklist-ui";
import { SeoChecklistClient } from "./seo-checklist-client";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/tools/seo-checklist", locale);

  return {
    title: t("tools_seo_checklist_title"),
    description: t("tools_seo_checklist_description"),
    alternates,
    openGraph: {
      title: t("tools_seo_checklist_title"),
      description: t("tools_seo_checklist_description"),
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
    twitter: {
      card: "summary_large_image",
      title: t("tools_seo_checklist_title"),
      description: t("tools_seo_checklist_description"),
    },
  };
}

export default async function SeoChecklistPage(): Promise<React.ReactElement> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/tools/seo-checklist", locale);
  const copy = getSeoChecklistUiCopy(locale === "ar" ? "ar" : "en");
  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    inLanguage: locale,
    name: t("tools_seo_checklist_title"),
    description: t("tools_seo_checklist_description"),
    url: alternates.canonical,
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
      url: alternates.canonical,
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
