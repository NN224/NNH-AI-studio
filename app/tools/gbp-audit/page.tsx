import type { Metadata } from "next";
import { FaqList } from "@/components/ui/faq-list";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { getGbpAuditUiCopy } from "@/lib/gbp-audit-ui";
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
    <main className="min-h-screen bg-background text-foreground selection:bg-primary/20 relative overflow-x-hidden">
      <JsonLd data={webAppSchema} />
      <JsonLd data={faqSchema} />

      <SiteHeader />

      <section className="relative z-10 pt-32 pb-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="max-w-xl mx-auto flex flex-col items-center gap-6 text-center">
            <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-muted ring-1 ring-border text-xs font-medium text-foreground">
              {copy.heroBadge}
            </span>
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
              {copy.heroTitle}
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed">
              {copy.heroDescription}
            </p>
            <div className="w-full text-start">
              <VenueCheck />
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="relative z-10 py-20 border-t border-border">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-3xl font-bold text-foreground mb-12 text-center">
              {copy.faqTitle}
            </h2>
            <FaqList items={copy.faqs} />
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
