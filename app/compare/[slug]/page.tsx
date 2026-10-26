import type { Metadata } from "next";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { CtaCircle } from "@/components/marketing/blueprint/cta-circle";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { SectionHeader } from "@/components/marketing/blueprint/section-header";
import { HairlineColumns } from "@/components/marketing/blueprint/hairline-columns";
import { HairlineFaq } from "@/components/marketing/blueprint/hairline-faq";
import { HairlineRows } from "@/components/marketing/blueprint/hairline-rows";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import { SplitSection } from "@/components/marketing/blueprint/split-section";
import { JsonLd } from "@/components/seo/json-ld";
import { getCompareUiCopy } from "@/lib/compare-ui";
import { getAllComparisonSlugs, getComparisonBySlug } from "../comparisons";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";
import { FeatureCell } from "./_components/feature-cell";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return getAllComparisonSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const data = getComparisonBySlug(slug, locale === "ar" ? "ar" : "en");
  if (!data) return {};

  const title = t("compare_slug_title", { competitor: data.competitor });
  const description = t("compare_slug_description", {
    competitor: data.competitor,
  });
  const alternates = buildAlternates(`/compare/${slug}`, locale);

  return {
    title,
    description,
    keywords: [
      `NNH AI Studio vs ${data.competitor}`,
      `${data.competitor} alternative`,
      `${data.competitor} comparison`,
      "local SEO tools",
      "GBP management",
    ],
    alternates,
    openGraph: {
      title,
      description,
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
  };
}

export default async function ComparisonPage({
  params,
}: PageProps): Promise<React.ReactElement> {
  const { slug } = await params;
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const tb = await getTranslations("blueprint_sales");
  const th = await getTranslations("home_v3.cta");
  const contentLocale = locale === "ar" ? "ar" : "en";
  const copy = getCompareUiCopy(contentLocale);
  const data = getComparisonBySlug(slug, contentLocale);

  if (!data) {
    notFound();
  }

  const title = t("compare_slug_title", { competitor: data.competitor });
  const description = t("compare_slug_description", {
    competitor: data.competitor,
  });
  const alternates = buildAlternates(`/compare/${slug}`, locale);

  const comparisonSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    inLanguage: locale,
    name: title,
    description,
    url: alternates.canonical,
    mainEntity: {
      "@type": "Table",
      about: `Feature comparison between NNH AI Studio and ${data.competitor}`,
    },
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: locale,
    mainEntity: data.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  const competitorName = data.competitor;

  return (
    <main className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <JsonLd data={comparisonSchema} />
      <JsonLd data={faqSchema} />
      <SiteHeader />

      <PageHero
        crumbs={[
          { label: copy.home, href: "/" },
          { label: copy.compare, href: "/compare" },
          { label: `${tb("compare_vs")} ${competitorName}` },
        ]}
        eyebrow={tb("compare_table_eyebrow")}
        before={tb("compare_vs")}
        accent={competitorName}
        description={data.heroSubtitle}
      >
        <Button asChild size="lg">
          <Link href="/pricing">{copy.tryFree}</Link>
        </Button>
      </PageHero>

      <SectionFrame index="02" className="flex flex-col gap-12 py-16 lg:py-24">
        <SectionHeader eyebrow={copy.feature} accent={copy.featureComparison} />
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-[40%] py-4 pe-4 text-sm">
                {copy.feature}
              </TableHead>
              <TableHead className="w-[30%] px-4 py-4 text-sm text-primary">
                NNH AI Studio
              </TableHead>
              <TableHead className="w-[30%] px-4 py-4 text-sm">
                {competitorName}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.features.map((feature) => (
              <TableRow key={feature.name}>
                <TableCell className="py-4 pe-4 text-sm font-medium text-foreground">
                  {feature.name}
                </TableCell>
                <TableCell className="px-4 py-4">
                  <FeatureCell value={feature.nnh} locale={contentLocale} />
                </TableCell>
                <TableCell className="px-4 py-4">
                  <FeatureCell
                    value={feature.competitor}
                    locale={contentLocale}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </SectionFrame>

      <SplitSection
        index="03"
        eyebrow={tb("compare_differences_eyebrow")}
        accent={copy.keyDifferences}
      >
        <div className="flex flex-col gap-6">
          {data.keyDifferences.map((paragraph, index) => (
            <p key={index} className="leading-relaxed text-muted-foreground">
              {paragraph}
            </p>
          ))}
        </div>
      </SplitSection>

      <SectionFrame index="04" className="flex flex-col gap-12 py-16 lg:py-24">
        <SectionHeader
          eyebrow={tb("compare_pricing_eyebrow")}
          accent={copy.pricingComparison}
        />
        <HairlineColumns
          columns={2}
          framed
          items={[
            { name: "NNH AI Studio", text: data.nnhPricing },
            { name: competitorName, text: data.competitorPricing },
          ].map((plan) => (
            <>
              <h3 className="text-xl font-semibold text-foreground">
                {plan.name}
              </h3>
              <p className="leading-relaxed text-muted-foreground">
                {plan.text}
              </p>
            </>
          ))}
        />
      </SectionFrame>

      <SectionFrame index="05" className="flex flex-col gap-12 py-16 lg:py-24">
        <SectionHeader
          eyebrow={tb("compare_verdict_eyebrow")}
          accent={copy.whoShouldChooseNnh}
        />
        <HairlineRows
          rows={[
            { title: "NNH AI Studio", body: data.whoShouldChooseNnh },
            {
              title: `${copy.whoShouldChooseCompetitorPrefix} ${competitorName}?`,
              body: data.whoShouldChooseCompetitor,
            },
          ]}
        />
      </SectionFrame>

      <SplitSection
        index="06"
        eyebrow={tb("compare_faq_eyebrow")}
        accent={copy.faqTitle}
      >
        <HairlineFaq items={data.faqs} />
      </SplitSection>

      <CtaCircle
        index="07"
        eyebrow={th("eyebrow")}
        accent={copy.ctaTitle}
        body={`${copy.ctaDescriptionPrefix} ${competitorName} ${copy.ctaDescriptionSuffix}`}
      >
        <Button asChild size="lg">
          <Link href="/pricing">{copy.tryFree}</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/compare">{copy.viewAllComparisons}</Link>
        </Button>
      </CtaCircle>

      <SiteFooter />
    </main>
  );
}
