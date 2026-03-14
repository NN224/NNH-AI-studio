import type { Metadata } from "next";
import type React from "react";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { GbpAuditClient } from "./gbp-audit-client";

export const metadata: Metadata = {
  title: "Free Google Business Profile Audit Tool | NNH AI Studio",
  description:
    "Audit your Google Business Profile for free. Get actionable recommendations to improve your local SEO and rank higher on Google Maps.",
  keywords: [
    "google business profile audit",
    "gbp audit tool",
    "google my business audit",
    "local SEO audit",
    "GBP optimization",
    "google maps ranking",
    "business profile checker",
    "local search optimization",
  ],
  alternates: {
    canonical: "https://nnh.ae/tools/gbp-audit",
    languages: {
      en: "https://nnh.ae/tools/gbp-audit",
      ar: "https://nnh.ae/ar/tools/gbp-audit",
      "x-default": "https://nnh.ae/tools/gbp-audit",
    },
  },
  openGraph: {
    title: "Free Google Business Profile Audit Tool | NNH AI Studio",
    description:
      "Audit your Google Business Profile for free. Get actionable recommendations to improve your local SEO and rank higher on Google Maps.",
    url: "https://nnh.ae/tools/gbp-audit",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Google Business Profile Audit Tool",
    description:
      "Audit your Google Business Profile for free. Get actionable recommendations to improve your local SEO.",
  },
};

const webAppSchema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Google Business Profile Audit Tool",
  description:
    "Free tool to audit your Google Business Profile and get actionable recommendations to improve your local SEO rankings.",
  url: "https://nnh.ae/tools/gbp-audit",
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
  mainEntity: [
    {
      "@type": "Question",
      name: "What is a Google Business Profile audit?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "A Google Business Profile (GBP) audit is a comprehensive review of your business listing on Google. It evaluates key factors like profile completeness, category accuracy, photo quality, review management, posting frequency, and NAP consistency to identify areas for improvement in your local SEO strategy.",
      },
    },
    {
      "@type": "Question",
      name: "How do I audit my Google Business Profile?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "You can audit your Google Business Profile using our free tool above. Enter your business name and city, then go through our 20-point checklist covering profile basics, visual content, reviews & engagement, activity & updates, and advanced optimization. You'll receive a score and personalized recommendations.",
      },
    },
    {
      "@type": "Question",
      name: "Is this GBP audit tool free?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, this Google Business Profile audit tool is completely free to use with no sign-up required. You can audit your profile, view your score, and download a PDF report with recommendations — all at no cost.",
      },
    },
    {
      "@type": "Question",
      name: "How often should I audit my Google Business Profile?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "We recommend auditing your Google Business Profile at least once per quarter (every 3 months). However, if you've recently made changes, received negative reviews, or noticed a drop in local search visibility, you should audit immediately to identify and fix issues.",
      },
    },
    {
      "@type": "Question",
      name: "What affects my Google Business Profile ranking?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Key ranking factors include: relevance (how well your profile matches search queries), distance (proximity to the searcher), and prominence (how well-known your business is). Specific factors include category accuracy, review quantity and quality, posting frequency, photo count, NAP consistency, and website quality.",
      },
    },
  ],
};

export default function GbpAuditPage(): React.ReactElement {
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

      {/* Interactive Audit Tool */}
      <div className="relative z-10">
        <GbpAuditClient />
      </div>

      {/* FAQ Section */}
      <section className="relative z-10 py-20 px-6 border-t border-zinc-800/50">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-12 text-center">
            Frequently Asked Questions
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
