import type { Metadata } from "next";
import type React from "react";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { comparisons } from "./comparisons";

export const metadata: Metadata = {
  title: "Compare NNH AI Studio vs Competitors | Local SEO Tool Comparison",
  description:
    "Compare NNH AI Studio with popular local SEO tools like Localo, BrightLocal, and Birdeye. Feature-by-feature comparison to help you choose the best tool for your business.",
  keywords: [
    "NNH AI Studio comparison",
    "local SEO tool comparison",
    "GBP management tools",
    "Localo alternative",
    "BrightLocal alternative",
    "Birdeye alternative",
  ],
  alternates: {
    canonical: "https://nnh.ae/compare",
    languages: {
      en: "https://nnh.ae/compare",
      ar: "https://nnh.ae/ar/compare",
      "x-default": "https://nnh.ae/compare",
    },
  },
};

const schema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "NNH AI Studio Comparison Hub",
  description:
    "Compare NNH AI Studio with popular local SEO tools. Feature-by-feature comparisons to help you choose the right tool.",
  url: "https://nnh.ae/compare",
  mainEntity: {
    "@type": "ItemList",
    itemListElement: Object.entries(comparisons).map(([slug, data], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: `NNH AI Studio vs ${data.competitor}`,
      url: `https://nnh.ae/compare/${slug}`,
    })),
  },
};

export default function CompareHubPage(): React.ReactElement {
  const comparisonList = Object.entries(comparisons);

  return (
    <main className="min-h-screen bg-[#020202] text-zinc-300 selection:bg-primary/20 selection:text-orange-200 relative overflow-x-hidden">
      <JsonLd data={schema} />

      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 blur-[120px] rounded-full opacity-40" />
      </div>
      <div className="fixed inset-0 z-0 bg-grid-pattern opacity-[0.03] pointer-events-none" />

      <SiteHeader />

      {/* Hero */}
      <section className="relative z-10 pt-32 pb-16">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium mb-6">
            Comparison Hub
          </span>
          <h1 className="text-4xl md:text-6xl font-semibold text-white tracking-tight mb-6">
            NNH AI Studio vs{" "}
            <span className="gradient-text-orange">The Competition</span>
          </h1>
          <p className="text-lg text-zinc-400 max-w-2xl mx-auto">
            See how NNH AI Studio compares to popular local SEO and GBP
            management tools. Honest, feature-by-feature comparisons to help you
            make the right choice.
          </p>
        </div>
      </section>

      {/* Comparison Cards */}
      <section className="relative z-10 pb-24">
        <div className="max-w-5xl mx-auto px-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {comparisonList.map(([slug, data]) => (
              <Link
                key={slug}
                href={`/compare/${slug}`}
                className="group block rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 backdrop-blur-sm transition-all duration-300 hover:border-primary/40 hover:bg-zinc-900/80 hover:shadow-lg hover:shadow-primary/5"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-sm">
                    NNH
                  </div>
                  <span className="text-zinc-500 text-sm">vs</span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-800 text-zinc-300 font-bold text-sm">
                    {data.competitor.charAt(0)}
                  </div>
                </div>
                <h2 className="text-xl font-semibold text-white mb-2 group-hover:text-primary transition-colors">
                  NNH AI Studio vs {data.competitor}
                </h2>
                <p className="text-sm text-zinc-400 mb-4">{data.tagline}</p>
                <span className="inline-flex items-center text-sm text-primary font-medium">
                  View comparison
                  <svg
                    className="ml-1 h-4 w-4 transition-transform group-hover:translate-x-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why Compare Section */}
      <section className="relative z-10 pb-24">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-2xl md:text-3xl font-semibold text-white mb-4">
            Why Choose NNH AI Studio?
          </h2>
          <p className="text-zinc-400 mb-8">
            NNH AI Studio is the AI-first local SEO platform that automates
            review responses, generates optimized posts, and provides predictive
            analytics — all starting at $29/month with unlimited locations.
          </p>
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center rounded-full bg-primary px-8 py-3 text-sm font-medium text-white transition-all hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/25"
          >
            Try NNH AI Studio Free
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
