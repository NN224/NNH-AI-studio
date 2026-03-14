import type { Metadata } from "next";
import type { ReactElement } from "react";
import { getTranslations } from "next-intl/server";
import ContactContent from "./contact-content";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("metadata");
  return {
    title: t.has("contact_title")
      ? t("contact_title")
      : "Contact NNH AI Studio — Support & Sales",
    description: t.has("contact_description")
      ? t("contact_description")
      : "Get in touch with NNH AI Studio team. We help businesses manage Google Business Profiles and optimize local SEO with AI.",
    keywords: [
      "Contact NNH AI Studio",
      "NNH AI Studio support",
      "local SEO help",
      "Google Business Profile support",
    ],
    alternates: {
      canonical: "https://nnh.ae/contact",
      languages: {
        en: "https://nnh.ae/contact",
        ar: "https://nnh.ae/ar/contact",
        "x-default": "https://nnh.ae/contact",
      },
    },
  };
}

export default function ContactPage(): ReactElement {
  return <ContactContent />;
}
