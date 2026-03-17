import type { Metadata } from "next";
import type React from "react";
import { getTranslations } from "next-intl/server";
import PrivacyContent from "./privacy-content";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal");

  return {
    title: t("privacy_title"),
    description: t("privacy_section1_content"),
    alternates: {
      canonical: "https://nnh.ae/privacy",
      languages: {
        en: "https://nnh.ae/privacy",
        ar: "https://nnh.ae/ar/privacy",
        "x-default": "https://nnh.ae/privacy",
      },
    },
  };
}

export default function PrivacyPage(): React.ReactElement {
  return <PrivacyContent />;
}
