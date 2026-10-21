import type { Metadata } from "next";
import type React from "react";
import { getTranslations } from "next-intl/server";
import { PricingContent } from "./pricing-content";
import { JsonLd } from "@/components/seo/json-ld";
import { getEntitlements } from "@/app/data/subscription";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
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
    alternates: {
      canonical: "https://nnh.ae/pricing",
      languages: {
        en: "https://nnh.ae/pricing",
        ar: "https://nnh.ae/ar/pricing",
        "x-default": "https://nnh.ae/pricing",
      },
    },
  };
}

const pricingSchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "NNH AI Studio Pricing",
  description: "Pricing plans for NNH AI Studio",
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
          description: "10+ locations, custom pricing with white label and API",
        },
      },
    ],
  },
};

export default async function PricingPage(): Promise<React.ReactElement> {
  const entitlements = await getEntitlements();
  const hasPaidPlan = entitlements.plan !== "free";

  return (
    <>
      <JsonLd data={pricingSchema} />
      <PricingContent hasPaidPlan={hasPaidPlan} />
    </>
  );
}
