import type { Metadata } from "next";
import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { CtaCircle } from "@/components/marketing/blueprint/cta-circle";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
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
  const th = await getTranslations("home_v3.cta");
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
    <main className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <JsonLd data={schema} />
      <SiteHeader />
      <PageHero
        eyebrow={copy.hubBadge}
        before={copy.hubHeroPrefix}
        accent={copy.hubHeroHighlight}
        description={copy.hubHeroDescription}
      />
      <SectionFrame index="02" className="py-16 lg:py-24">
        <ul className="border-t border-border">
          {comparisonList.map(([slug, data]) => (
            <li key={slug} className="border-b border-border">
              <Link
                href={`/compare/${slug}`}
                className="group grid grid-cols-1 items-center gap-3 py-8 md:grid-cols-12 md:gap-8"
              >
                <h2 className="text-2xl font-semibold text-foreground md:col-span-5">
                  NNH AI Studio vs {data.competitor}
                </h2>
                <p className="leading-relaxed text-muted-foreground md:col-span-5">
                  {data.tagline}
                </p>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-foreground group-hover:text-primary md:col-span-2 md:justify-end">
                  {copy.viewComparison}
                  <ArrowRight
                    className="size-4 rtl:-scale-x-100"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </SectionFrame>
      <CtaCircle
        index="03"
        eyebrow={th("eyebrow")}
        accent={copy.whyChooseTitle}
        body={copy.whyChooseDescription}
      >
        <Button asChild size="lg">
          <Link href="/pricing">{copy.tryFree}</Link>
        </Button>
      </CtaCircle>
      <SiteFooter />
    </main>
  );
}
