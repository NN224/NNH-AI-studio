import type { Metadata } from "next";
import type React from "react";
import { getTranslations } from "next-intl/server";
import StatusContent from "./status-content";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("status_page");

  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: "https://nnh.ae/status",
      languages: {
        en: "https://nnh.ae/status",
        ar: "https://nnh.ae/ar/status",
        "x-default": "https://nnh.ae/status",
      },
    },
  };
}

export default function StatusPage(): React.ReactElement {
  return <StatusContent />;
}
