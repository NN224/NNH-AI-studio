import type { Metadata } from "next";
import { FaqList } from "@/components/ui/faq-list";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { getReviewGeneratorUiCopy } from "@/lib/review-generator-ui";
import { ReviewGeneratorClient } from "./review-generator-client";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/tools/review-generator", locale);

  return {
    title: t("tools_review_generator_title"),
    description: t("tools_review_generator_description"),
    alternates,
    openGraph: {
      title: t("tools_review_generator_title"),
      description: t("tools_review_generator_description"),
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
    twitter: {
      card: "summary_large_image",
      title: t("tools_review_generator_title"),
      description: t("tools_review_generator_description"),
    },
  };
}

export default async function ReviewGeneratorPage(): Promise<React.ReactElement> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/tools/review-generator", locale);
  const copy = getReviewGeneratorUiCopy(locale === "ar" ? "ar" : "en");
  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    inLanguage: locale,
    name: t("tools_review_generator_title"),
    description: t("tools_review_generator_description"),
    url: alternates.canonical,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Any",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    publisher: {
      "@type": "Organization",
      name: "NNH AI Studio",
      url: alternates.canonical,
    },
  };
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: copy.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <main className="min-h-screen bg-ui-0 text-ui-8 selection:bg-primary/20 selection:text-brand-200 relative overflow-x-hidden">
      <JsonLd data={webAppSchema} />
      <JsonLd data={faqSchema} />

      {/* Ambient Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 blur-[120px] rounded-full opacity-40" />
        <div className="absolute bottom-[20%] right-0 w-[600px] h-[400px] bg-blue-900/5 blur-[120px] rounded-full opacity-20" />
      </div>
      <div className="fixed inset-0 z-0 bg-grid-pattern opacity-[0.03] pointer-events-none" />

      <SiteHeader />

      <div className="relative z-10">
        <ReviewGeneratorClient />
      </div>

      {/* FAQ Section */}
      <section className="relative z-10 py-20 px-6 border-t border-ui-3/50">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-ui-12 mb-12 text-center">
            {copy.faqTitle}
          </h2>
          <FaqList items={copy.faqs} />
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
