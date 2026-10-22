import type { Metadata } from "next";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import {
  SiteHeader,
  Pricing,
  FAQ,
  CTASection,
  SiteFooter,
} from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { HeroV2 } from "@/components/marketing/hero-v2/hero-v2";
import { FactsStrip } from "@/components/marketing/home/facts-strip";
import { ReviewsStory } from "@/components/marketing/home/reviews-story";
import { FeaturePair } from "@/components/marketing/home/feature-pair";
import { SeasonsSection } from "@/components/marketing/home/seasons-section";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/", locale);

  return {
    title: t("home_title"),
    description: t("home_description"),
    alternates,
    openGraph: {
      title: t("home_title"),
      description: t("home_description"),
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
  };
}

export default async function HomePage(): Promise<React.ReactElement> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/", locale);

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    inLanguage: locale,
    name: t("site_name"),
    url: alternates.canonical,
  };

  const softwareSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    inLanguage: locale,
    name: t("site_name"),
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
    description: t("home_description"),
  };

  return (
    <main className="min-h-screen bg-[#020202] text-zinc-300 selection:bg-primary/20 selection:text-orange-200 relative overflow-x-hidden">
      <JsonLd data={websiteSchema} />
      <JsonLd data={softwareSchema} />

      {/* Ambient Background Glows */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 blur-[120px] rounded-full opacity-40" />
      </div>

      {/* Navigation */}
      <SiteHeader />

      {/* Main Content */}
      <HeroV2 />
      <FactsStrip />
      <ReviewsStory />
      <FeaturePair />
      <SeasonsSection />
      <Pricing />
      <FAQ />
      <CTASection />

      {/* Footer */}
      <SiteFooter />
    </main>
  );
}
