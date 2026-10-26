import type { Metadata } from "next";
import { HairlineFaq } from "@/components/marketing/blueprint/hairline-faq";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { getGbpAuditUiCopy } from "@/lib/gbp-audit-ui";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import { splitTitle } from "@/components/marketing/blueprint/split-title";
import { VenueCheck } from "@/components/marketing/hero-v2/venue-check";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/tools/gbp-audit", locale);

  return {
    title: t("tools_gbp_audit_title"),
    description: t("tools_gbp_audit_description"),
    alternates,
    openGraph: {
      title: t("tools_gbp_audit_title"),
      description: t("tools_gbp_audit_description"),
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
    twitter: {
      card: "summary_large_image",
      title: t("tools_gbp_audit_title"),
      description: t("tools_gbp_audit_description"),
    },
  };
}

export default async function GbpAuditPage(): Promise<React.ReactElement> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/tools/gbp-audit", locale);
  const copy = getGbpAuditUiCopy(locale === "ar" ? "ar" : "en");
  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    inLanguage: locale,
    name: t("tools_gbp_audit_title"),
    description: t("tools_gbp_audit_description"),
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
    <main className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <JsonLd data={webAppSchema} />
      <JsonLd data={faqSchema} />

      <SiteHeader />

      <PageHero
        eyebrow={copy.heroBadge}
        {...splitTitle(copy.heroTitle, copy.heroAccent)}
        description={copy.heroDescription}
      >
        <div className="w-full max-w-xl text-start">
          <VenueCheck />
        </div>
      </PageHero>

      <SectionFrame className="py-16 lg:py-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-10 text-3xl font-semibold tracking-tight text-foreground">
            {copy.faqTitle}
          </h2>
          <HairlineFaq items={copy.faqs} />
        </div>
      </SectionFrame>

      <SiteFooter />
    </main>
  );
}
