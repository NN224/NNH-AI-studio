import type { Metadata } from "next";
import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { getCompareUiCopy } from "@/lib/compare-ui";
import { comparisons, comparisonsAr } from "./comparisons";
import {
  SITE_BASE_URL,
  localizePath,
  buildAlternates,
} from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/compare", locale);

  return {
    title: t("compare_title"),
    description: t("compare_description"),
    keywords: [
      "NNH AI Studio comparison",
      "local SEO tool comparison",
      "GBP management tools",
      "Localo alternative",
      "BrightLocal alternative",
      "Birdeye alternative",
    ],
    alternates,
    openGraph: {
      title: t("compare_title"),
      description: t("compare_description"),
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
  };
}

export default async function CompareHubPage(): Promise<React.ReactElement> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/compare", locale);
  const copy = getCompareUiCopy(locale === "ar" ? "ar" : "en");
  const currentComparisons = locale === "ar" ? comparisonsAr : comparisons;
  const comparisonList = Object.entries(currentComparisons);
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    inLanguage: locale,
    name: t("compare_title"),
    description: t("compare_description"),
    url: alternates.canonical,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: comparisonList.map(([slug, data], index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: `NNH AI Studio vs ${data.competitor}`,
        url: `${SITE_BASE_URL}${localizePath(`/compare/${slug}`, locale)}`,
      })),
    },
  };

  return (
    <main className="min-h-screen bg-background text-foreground relative overflow-x-hidden">
      <JsonLd data={schema} />

      <SiteHeader />

      {/* Hero */}
      <section className="relative z-10 pt-32 pb-16">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 text-center">
          <Badge variant="outline" className="mb-6">
            {copy.hubBadge}
          </Badge>
          <h1 className="text-4xl md:text-6xl font-semibold text-foreground tracking-tight mb-6">
            {copy.hubHeroPrefix} <span>{copy.hubHeroHighlight}</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {copy.hubHeroDescription}
          </p>
        </div>
      </section>

      {/* Comparison Cards */}
      <section className="relative z-10 pb-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {comparisonList.map(([slug, data]) => (
              <Link
                key={slug}
                href={`/compare/${slug}`}
                className="group block"
              >
                <Card size="compact" interactive className="h-full p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-foreground font-bold text-sm">
                      NNH
                    </div>
                    <span className="text-muted-foreground text-sm">vs</span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-foreground font-bold text-sm">
                      {data.competitor.charAt(0)}
                    </div>
                  </div>
                  <h2 className="text-xl font-semibold text-foreground mb-2 group-hover:underline">
                    NNH AI Studio vs {data.competitor}
                  </h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    {data.tagline}
                  </p>
                  <span className="inline-flex items-center text-sm text-foreground font-medium">
                    {copy.viewComparison}
                    <svg
                      className="ms-1 h-4 w-4 transition-transform rtl:rotate-180 group-hover:translate-x-1 rtl:group-hover:-translate-x-1"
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
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why Compare Section */}
      <section className="relative z-10 pb-24">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 text-center">
          <h2 className="text-2xl md:text-3xl font-semibold text-foreground mb-4">
            {copy.whyChooseTitle}
          </h2>
          <p className="text-muted-foreground mb-8 max-w-3xl mx-auto">
            {copy.whyChooseDescription}
          </p>
          <Button asChild size="lg">
            <Link href="/pricing">{copy.tryFree}</Link>
          </Button>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
