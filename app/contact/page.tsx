import type { Metadata } from "next";
import type { ReactElement } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import ContactContent from "./contact-content";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/contact", locale);

  return {
    title: t("contact_title"),
    description: t("contact_description"),
    alternates,
    openGraph: {
      title: t("contact_title"),
      description: t("contact_description"),
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
  };
}

export default function ContactPage(): ReactElement {
  return <ContactContent />;
}
