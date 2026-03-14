import type { Metadata } from "next";
import type React from "react";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { ReviewGeneratorClient } from "./review-generator-client";

export const metadata: Metadata = {
  title: "Free AI Google Review Response Generator | NNH AI Studio",
  description:
    "Generate professional, personalized responses to Google reviews instantly. Free tool — no signup required. Choose from multiple tones and styles.",
  keywords: [
    "google review response generator",
    "review reply generator",
    "ai review response",
    "google business review reply",
    "review response templates",
    "free review response tool",
  ],
  alternates: {
    canonical: "https://nnh.ae/tools/review-generator",
    languages: {
      en: "https://nnh.ae/tools/review-generator",
      ar: "https://nnh.ae/ar/tools/review-generator",
      "x-default": "https://nnh.ae/tools/review-generator",
    },
  },
  openGraph: {
    title: "Free AI Google Review Response Generator | NNH AI Studio",
    description:
      "Generate professional, personalized responses to Google reviews instantly. Free tool — no signup required.",
    url: "https://nnh.ae/tools/review-generator",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free AI Google Review Response Generator",
    description:
      "Generate professional responses to Google reviews. Free — no signup required.",
  },
};

// WebApplication schema
const webAppSchema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Google Review Response Generator",
  description:
    "Free tool to generate professional, personalized responses to Google reviews. Choose from multiple tones and get 3 response variations instantly.",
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

// FAQ schema with 5 questions
const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "How does the review response generator work?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Our tool analyzes the review text for key topics and sentiment, then generates 3 professional response variations based on your chosen tone. It works entirely in your browser — no AI API calls, instant results.",
      },
    },
    {
      "@type": "Question",
      name: "Is the review response generator free?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes, completely free with no sign-up required. Generate unlimited review responses for any star rating and tone.",
      },
    },
    {
      "@type": "Question",
      name: "Should I respond to all Google reviews?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes! Google recommends responding to all reviews. Responding shows customers you care, improves your local SEO, and builds trust with potential customers who read your reviews.",
      },
    },
    {
      "@type": "Question",
      name: "How quickly should I respond to reviews?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Ideally within 24-48 hours. Quick responses show you're attentive to customer feedback. For negative reviews, responding promptly can help resolve issues before they escalate.",
      },
    },
    {
      "@type": "Question",
      name: "Can I customize the generated responses?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Absolutely! The generated responses are starting points. We recommend personalizing them with specific details about the customer's experience before posting.",
      },
    },
  ],
};

export default function ReviewGeneratorPage(): React.ReactElement {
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
