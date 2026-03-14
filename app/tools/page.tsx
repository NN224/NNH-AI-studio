import type { Metadata } from "next";
import type React from "react";
import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import {
  ArrowRight,
  Search,
  MessageSquare,
  ClipboardList,
  Sparkles,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Free Local SEO Tools | NNH AI Studio",
  description:
    "Free tools to audit and optimize your Google Business Profile. Improve your local SEO, manage reviews, and rank higher on Google Maps.",
  keywords: [
    "free local SEO tools",
    "Google Business Profile tools",
    "GBP audit tool",
    "local SEO checker",
    "Google Maps optimization",
  ],
  alternates: {
    canonical: "https://nnh.ae/tools",
    languages: {
      en: "https://nnh.ae/tools",
      ar: "https://nnh.ae/ar/tools",
      "x-default": "https://nnh.ae/tools",
    },
  },
};

const toolsSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Free Local SEO Tools",
  description: "Free tools to audit and optimize your Google Business Profile.",
  url: "https://nnh.ae/tools",
  publisher: {
    "@type": "Organization",
    name: "NNH AI Studio",
    url: "https://nnh.ae",
  },
};

interface Tool {
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
  available: boolean;
}

const tools: Tool[] = [
  {
    title: "Google Business Profile Audit",
    description:
      "Get a comprehensive audit of your Google Business Profile with actionable recommendations to improve your local SEO rankings.",
    href: "/tools/gbp-audit",
    icon: Search,
    badge: "Free",
    available: true,
  },
  {
    title: "Review Response Generator",
    description:
      "Generate professional, personalized responses to Google reviews instantly. Choose from 4 tones and get 3 response variations — no AI API needed.",
    href: "/tools/review-generator",
    icon: MessageSquare,
    badge: "Free",
    available: true,
  },
  {
    title: "Local SEO Checklist",
    description:
      "Interactive checklist with 50+ items across 6 categories. Track your progress, get how-to guides, and export as PDF.",
    href: "/tools/seo-checklist",
    icon: ClipboardList,
    badge: "Free",
    available: true,
  },
];

export default function ToolsPage(): React.ReactElement {
  return (
    <main className="min-h-screen bg-[#020202] text-zinc-300 selection:bg-primary/20 selection:text-orange-200 relative overflow-x-hidden">
      <JsonLd data={toolsSchema} />

      {/* Ambient Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 blur-[120px] rounded-full opacity-40" />
      </div>
      <div className="fixed inset-0 z-0 bg-grid-pattern opacity-[0.03] pointer-events-none" />

      <SiteHeader />

      {/* Hero */}
      <section className="relative z-10 pt-32 pb-16 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-sm font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            100% Free — No Sign-up Required
          </span>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
            Free Local SEO Tools
          </h1>
          <p className="text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Professional-grade tools to audit, optimize, and grow your Google
            Business Profile — completely free, no account needed.
          </p>
        </div>
      </section>

      {/* Tools Grid */}
      <section className="relative z-10 pb-32 px-6">
        <div className="max-w-4xl mx-auto grid gap-6">
          {tools.map((tool) => {
            const Icon = tool.icon;
            const cardClass = `group block rounded-2xl border p-6 md:p-8 transition-all duration-300 ${
              tool.available
                ? "border-zinc-800 bg-zinc-900/30 hover:border-orange-500/40 hover:bg-zinc-900/50 cursor-pointer"
                : "border-zinc-800/50 bg-zinc-900/10 opacity-60 cursor-default"
            }`;

            const cardContent = (
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div
                    className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${
                      tool.available
                        ? "bg-orange-500/10 text-orange-400 group-hover:bg-orange-500/20"
                        : "bg-zinc-800/50 text-zinc-500"
                    } transition-colors`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h2 className="text-xl font-semibold text-white">
                        {tool.title}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          tool.available
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : "bg-zinc-800 text-zinc-500 border border-zinc-700"
                        }`}
                      >
                        {tool.badge}
                      </span>
                    </div>
                    <p className="text-zinc-400 leading-relaxed">
                      {tool.description}
                    </p>
                  </div>
                </div>
                {tool.available && (
                  <ArrowRight className="w-5 h-5 text-zinc-600 group-hover:text-orange-400 transition-colors flex-shrink-0 mt-1" />
                )}
              </div>
            );

            return tool.available ? (
              <Link key={tool.title} href={tool.href} className={cardClass}>
                {cardContent}
              </Link>
            ) : (
              <div key={tool.title} className={cardClass}>
                {cardContent}
              </div>
            );
          })}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
