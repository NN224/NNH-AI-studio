import type { Metadata } from "next";
import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { Card } from "@/components/ui/card";
import { JsonLd } from "@/components/seo/json-ld";
import { getToolsUiCopy } from "@/lib/tools-ui";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";
import {
  ArrowRight,
  Search,
  MessageSquare,
  ClipboardList,
  Sparkles,
} from "lucide-react";

interface Tool {
  title: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
  available: boolean;
}

const toolIcons: Tool[] = [
  {
    title: "Google Business Profile Audit",
    description: "",
    href: "/tools/gbp-audit",
    icon: Search,
    badge: "",
    available: true,
  },
  {
    title: "Review Response Generator",
    description: "",
    href: "/tools/review-generator",
    icon: MessageSquare,
    badge: "",
    available: true,
  },
  {
    title: "Local SEO Checklist",
    description: "",
    href: "/tools/seo-checklist",
    icon: ClipboardList,
    badge: "",
    available: true,
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/tools", locale);

  return {
    title: t("tools_title"),
    description: t("tools_description"),
    alternates,
    openGraph: {
      title: t("tools_title"),
      description: t("tools_description"),
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
  };
}

export default async function ToolsPage(): Promise<React.ReactElement> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/tools", locale);
  const copy = getToolsUiCopy(locale === "ar" ? "ar" : "en");
  const tools = toolIcons.map((tool, index) => ({
    ...tool,
    ...copy.tools[index],
  }));
  const toolsSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    inLanguage: locale,
    name: t("tools_title"),
    description: t("tools_description"),
    url: alternates.canonical,
    publisher: {
      "@type": "Organization",
      name: "NNH AI Studio",
      url: alternates.canonical,
    },
  };

  return (
    <main className="min-h-screen bg-ui-0 text-ui-8 selection:bg-primary/20 selection:text-brand-200 relative overflow-x-hidden">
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
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            {copy.heroBadge}
          </span>
          <h1 className="text-4xl md:text-5xl font-bold text-ui-12 mb-4 tracking-tight">
            {copy.heroTitle}
          </h1>
          <p className="text-lg text-ui-7 max-w-2xl mx-auto leading-relaxed">
            {copy.heroDescription}
          </p>
        </div>
      </section>

      {/* Tools Grid */}
      <section className="relative z-10 pb-32 px-6">
        <div className="max-w-4xl mx-auto grid gap-6">
          {tools.map((tool) => {
            const Icon = tool.icon;
            const cardClass = `group p-6 md:p-8 transition-all duration-300 ${
              tool.available
                ? "border-ui-3 bg-ui-2/30 hover:border-brand-500/40 hover:bg-ui-2/50 cursor-pointer"
                : "border-ui-3/50 bg-ui-2/10 opacity-60 cursor-default"
            }`;

            const cardContent = (
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div
                    className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${
                      tool.available
                        ? "bg-brand-500/10 text-brand-400 group-hover:bg-brand-500/20"
                        : "bg-ui-3/50 text-ui-6"
                    } transition-colors`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h2 className="text-xl font-semibold text-ui-12">
                        {tool.title}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          tool.available
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : "bg-ui-3 text-ui-6 border border-ui-4"
                        }`}
                      >
                        {tool.badge}
                      </span>
                    </div>
                    <p className="text-ui-7 leading-relaxed">
                      {tool.description}
                    </p>
                  </div>
                </div>
                {tool.available && (
                  <ArrowRight className="w-5 h-5 text-ui-5 group-hover:text-brand-400 transition-colors flex-shrink-0 mt-1" />
                )}
              </div>
            );

            return tool.available ? (
              <Link key={tool.title} href={tool.href} className="group block">
                <Card size="compact" className={cardClass}>
                  {cardContent}
                </Card>
              </Link>
            ) : (
              <Card key={tool.title} size="compact" className={cardClass}>
                {cardContent}
              </Card>
            );
          })}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
