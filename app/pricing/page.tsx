import type { Metadata } from "next";
import type React from "react";
import { getTranslations } from "next-intl/server";
import { PricingContent } from "./pricing-content";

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
  };
}

export default function PricingPage(): React.ReactElement {
  return <PricingContent />;
}
