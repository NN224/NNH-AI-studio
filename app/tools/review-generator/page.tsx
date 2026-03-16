import type { Metadata } from "next";
import type React from "react";
import { getLocale } from "next-intl/server";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { getReviewGeneratorUiCopy } from "@/lib/review-generator-ui";
import { ReviewGeneratorClient } from "./review-generator-client";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const copy = getReviewGeneratorUiCopy(locale === "ar" ? "ar" : "en");

  return {
    title: copy.metadata.title,
    description: copy.metadata.description,
    keywords: [...copy.metadata.keywords],
    alternates: {
      canonical: "https://nnh.ae/tools/review-generator",
      languages: {
        en: "https://nnh.ae/tools/review-generator",
        ar: "https://nnh.ae/ar/tools/review-generator",
        "x-default": "https://nnh.ae/tools/review-generator",
      },
    },
    openGraph: {
      title: copy.metadata.openGraphTitle,
      description: copy.metadata.openGraphDescription,
      url: "https://nnh.ae/tools/review-generator",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: copy.metadata.twitterTitle,
      description: copy.metadata.twitterDescription,
    },
  };
}

export default async function ReviewGeneratorPage(): Promise<React.ReactElement> {
  const locale = await getLocale();
  const copy = getReviewGeneratorUiCopy(locale === "ar" ? "ar" : "en");
  const webAppSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: copy.metadata.schemaName,
    description: copy.metadata.schemaDescription,
    url: "https://nnh.ae/tools/review-generator",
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
      url: "https://nnh.ae",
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
    <main className="min-h-screen bg-[#020202] text-zinc-300 selection:bg-primary/20 selection:text-orange-200 relative overflow-x-hidden">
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
      <section className="relative z-10 py-20 px-6 border-t border-zinc-800/50">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-12 text-center">
            {copy.faqTitle}
          </h2>
          <div className="space-y-6">
            {(
              faqSchema.mainEntity as Array<{
                name: string;
                acceptedAnswer: { text: string };
              }>
            ).map((faq) => (
              <details
                key={faq.name}
                className="group rounded-xl border border-zinc-800 bg-zinc-900/30 overflow-hidden"
              >
                <summary className="flex items-center justify-between cursor-pointer px-6 py-4 text-white font-medium hover:bg-zinc-900/50 transition-colors list-none">
                  {faq.name}
                  <svg
                    className="w-5 h-5 text-zinc-500 group-open:rotate-180 transition-transform"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </summary>
                <div className="px-6 pb-4 text-zinc-400 leading-relaxed">
                  {faq.acceptedAnswer.text}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
