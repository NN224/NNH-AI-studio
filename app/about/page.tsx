import type { Metadata } from "next";
import type React from "react";
import { getTranslations } from "next-intl/server";
import AboutContent from "./about-content";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return {
    title: t.has("about_title")
      ? t("about_title")
      : "About NNH AI Studio — AI-Powered Local SEO Platform",
    description: t.has("about_description")
      ? t("about_description")
      : "Learn about NNH AI Studio, the AI-powered platform for Google Business Profile management, automated reviews, and local SEO optimization.",
    keywords: [
      "About NNH AI Studio",
      "AI local SEO platform",
      "Google Business Profile management",
      "automated reviews",
      "local SEO optimization",
    ],
    alternates: {
      canonical: "https://nnh.ae/about",
      languages: {
        en: "https://nnh.ae/about",
        ar: "https://nnh.ae/ar/about",
        "x-default": "https://nnh.ae/about",
      },
    },
  };
}

export default function AboutPage(): React.ReactElement {
  return <AboutContent />;
}
