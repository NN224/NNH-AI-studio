import type { Metadata } from "next";
import type React from "react";
import { getTranslations } from "next-intl/server";
import TermsContent from "./terms-content";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal");

  return {
    title: t("terms_title"),
    description: t("terms_section1_content"),
    alternates: {
      canonical: "https://nnh.ae/terms",
      languages: {
        en: "https://nnh.ae/terms",
        ar: "https://nnh.ae/ar/terms",
        "x-default": "https://nnh.ae/terms",
      },
    },
  };
}

export default function TermsPage(): React.ReactElement {
  return <TermsContent />;
}
