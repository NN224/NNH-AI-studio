import type { Metadata } from "next";
import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import { splitTitle } from "@/components/marketing/blueprint/split-title";
import { JsonLd } from "@/components/seo/json-ld";
import { getToolsUiCopy } from "@/lib/tools-ui";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";
import { ArrowRight, Search, MessageSquare, ClipboardList } from "lucide-react";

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
    <main className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <JsonLd data={toolsSchema} />

      <SiteHeader />

      <PageHero
        eyebrow={copy.heroBadge}
        {...splitTitle(copy.heroTitle, copy.heroAccent)}
        description={copy.heroDescription}
      />

      <SectionFrame className="py-12 lg:py-16">
        <ul className="border-y border-border">
          {tools.map((tool) => {
            const Icon = tool.icon;
            const row = (
              <>
                <span className="flex size-12 shrink-0 items-center justify-center rounded-md border border-border bg-card text-primary">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <span className="flex flex-1 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-3">
                    <h2 className="text-xl font-semibold text-foreground">
                      {tool.title}
                    </h2>
                    <span className="rounded-sm border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      {tool.badge}
                    </span>
                  </span>
                  <span className="leading-relaxed text-muted-foreground">
                    {tool.description}
                  </span>
                </span>
                {tool.available && (
                  <ArrowRight
                    className="size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary rtl:rotate-180"
                    aria-hidden="true"
                  />
                )}
              </>
            );
            const rowClass =
              "group flex items-start gap-5 px-2 py-8 md:px-6 [li:not(:first-child)>&]:border-t [li:not(:first-child)>&]:border-border";
            return (
              <li key={tool.title}>
                {tool.available ? (
                  <Link
                    href={tool.href}
                    className={`${rowClass} transition-colors hover:bg-card`}
                  >
                    {row}
                  </Link>
                ) : (
                  <div className={`${rowClass} opacity-60`}>{row}</div>
                )}
              </li>
            );
          })}
        </ul>
      </SectionFrame>

      <SiteFooter />
    </main>
  );
}
