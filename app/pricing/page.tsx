import type { Metadata } from "next";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteFooter, SiteHeader } from "@/components/marketing";
import { PricingContent } from "./pricing-content";
import { JsonLd } from "@/components/seo/json-ld";
import { getEntitlements } from "@/app/data/subscription";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/pricing", locale);

  return {
    title: t("pricing_title"),
    description: t("pricing_description"),
    keywords: [
      "NNH AI Studio pricing",
      "Local SEO pricing",
      "GMB management cost",
      "Review management pricing",
      "AI review replies",
    ],
    alternates,
    openGraph: {
      title: t("pricing_title"),
      description: t("pricing_description"),
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
  };
}

export default async function PricingPage(): Promise<React.ReactElement> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/pricing", locale);
  const entitlements = await getEntitlements();
  const hasPaidPlan = entitlements.plan !== "free";
  const tFaq = await getTranslations("pricing_page");
  // The FAQ answers are collapsed on the page; this keeps them readable for search engines.
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [1, 2, 3, 4].map((num) => ({
      "@type": "Question",
      name: tFaq(`faq_q${num}`),
      acceptedAnswer: { "@type": "Answer", text: tFaq(`faq_a${num}`) },
    })),
  };

  const pricingSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    inLanguage: locale,
    name: t("pricing_title"),
    description: t("pricing_description"),
    url: alternates.canonical,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          item: {
            "@type": "Offer",
            name: "Free",
            price: "0",
            priceCurrency: "USD",
            description: "One location with review analysis and limited AI",
          },
        },
        {
          "@type": "ListItem",
          position: 2,
          item: {
            "@type": "Offer",
            name: "Pro",
            price: "19",
            priceCurrency: "USD",
            description: "Everything, unlimited, $19 per location per month",
          },
        },
        {
          "@type": "ListItem",
          position: 3,
          item: {
            "@type": "Offer",
            name: "Agency",
            price: "0",
            priceCurrency: "USD",
            description:
              "10+ locations, custom pricing with white label and API",
          },
        },
      ],
    },
  };

  return (
    <main className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <JsonLd data={pricingSchema} />
      <JsonLd data={faqSchema} />
      <SiteHeader />
      <PricingContent hasPaidPlan={hasPaidPlan} />
      <SiteFooter />
    </main>
  );
}
