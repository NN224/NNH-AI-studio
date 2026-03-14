import type { Metadata } from "next";
import type React from "react";
import { getTranslations } from "next-intl/server";
import { PricingContent } from "./pricing-content";
import { JsonLd } from "@/components/seo/json-ld";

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
          name: "Starter",
          price: "29",
          priceCurrency: "USD",
          description: "For small businesses getting started with local SEO",
        },
      },
      {
        "@type": "ListItem",
        position: 2,
        item: {
          "@type": "Offer",
          name: "Professional",
          price: "79",
          priceCurrency: "USD",
          description: "For growing businesses needing advanced features",
        },
      },
      {
        "@type": "ListItem",
        position: 3,
        item: {
          "@type": "Offer",
          name: "Enterprise",
          price: "199",
          priceCurrency: "USD",
          description: "For large organizations with multiple locations",
        },
      },
    ],
  },
};

export default function PricingPage(): React.ReactElement {
  return (
    <>
      <JsonLd data={pricingSchema} />
      <PricingContent />
    </>
  );
}
