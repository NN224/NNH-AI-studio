import type { Metadata } from "next";
import type React from "react";
import { getTranslations } from "next-intl/server";
import FeaturesContent from "./features-content";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return {
    title: t.has("features_title")
      ? t("features_title")
      : "Local SEO Features — AI-Powered GBP Management | NNH AI Studio",
    description: t.has("features_description")
      ? t("features_description")
      : "Explore NNH AI Studio features: automated review responses, competitor analysis, multi-location management, and AI-powered local SEO tools.",
    keywords: [
      "Local SEO features",
      "AI GBP management",
      "automated review responses",
      "competitor analysis",
      "multi-location management",
      "Google Business Profile tools",
    ],
    alternates: {
      canonical: "https://nnh.ae/features",
      languages: {
        en: "https://nnh.ae/features",
        ar: "https://nnh.ae/ar/features",
        "x-default": "https://nnh.ae/features",
      },
    },
  };
}

export default function FeaturesPage(): React.ReactElement {
  return <FeaturesContent />;
}
