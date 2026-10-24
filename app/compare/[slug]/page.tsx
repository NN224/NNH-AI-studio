import type { Metadata } from "next";
import { FaqList } from "@/components/ui/faq-list";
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
import { Card } from "@/components/ui/card";
import { SiteHeader, SiteFooter } from "@/components/marketing";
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

  return (
    <main className="min-h-screen bg-ui-0 text-ui-8 selection:bg-primary/20 selection:text-brand-200 relative overflow-x-hidden">
      <JsonLd data={comparisonSchema} />
      <JsonLd data={faqSchema} />

      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 blur-[120px] rounded-full opacity-40" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[400px] bg-info-bg/10 blur-[120px] rounded-full opacity-20" />
      </div>
      <div className="fixed inset-0 z-0 bg-grid-pattern opacity-[0.03] pointer-events-none" />

      <SiteHeader />

      {/* Breadcrumb */}
      <nav className="relative z-10 pt-28 pb-4">
        <div className="max-w-5xl mx-auto px-6">
          <ol className="flex items-center gap-2 text-sm text-ui-6">
            <li>
              <Link href="/" className="hover:text-ui-8 transition-colors">
                {copy.home}
              </Link>
            </li>
            <li>/</li>
            <li>
              <Link
                href="/compare"
                className="hover:text-ui-8 transition-colors"
              >
                {copy.compare}
              </Link>
            </li>
            <li>/</li>
            <li className="text-ui-8">NNH AI Studio vs {data.competitor}</li>
          </ol>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 pb-16 pt-8">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="flex items-center justify-center gap-6 mb-8">
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 text-primary font-bold text-lg">
                NNH
              </div>
              <span className="text-sm font-medium text-ui-12">
                NNH AI Studio
              </span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-2xl font-bold text-ui-6">VS</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-ui-3 border border-ui-4 text-ui-8 font-bold text-lg">
                {data.competitor.charAt(0)}
              </div>
              <span className="text-sm font-medium text-ui-12">
                {data.competitor}
              </span>
            </div>
          </div>

          <h1 className="text-3xl md:text-5xl font-semibold text-ui-12 tracking-tight mb-6">
            NNH AI Studio vs {data.competitor}
          </h1>
          <p className="text-lg text-ui-7 max-w-2xl mx-auto">
            {data.heroSubtitle}
          </p>
        </div>
      </section>

      {/* Feature Comparison Table */}
      <section className="relative z-10 pb-20">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-semibold text-ui-12 text-center mb-10">
            {copy.featureComparison}
          </h2>
          <Card size="compact" className="overflow-hidden p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-ui-2/80 hover:bg-ui-2/80">
                  <TableHead className="w-[40%] px-6 py-4 text-sm">
                    {copy.feature}
                  </TableHead>
                  <TableHead className="w-[30%] px-6 py-4 text-sm text-primary">
                    NNH AI Studio
                  </TableHead>
                  <TableHead className="w-[30%] px-6 py-4 text-sm">
                    {data.competitor}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.features.map((feature, index) => (
                  <TableRow
                    key={feature.name}
                    className={index % 2 === 0 ? "bg-ui-2/30" : undefined}
                  >
                    <TableCell className="px-6 py-4 text-sm font-medium text-foreground">
                      {feature.name}
                    </TableCell>
                    <TableCell className="px-6 py-4">
                      <FeatureCell value={feature.nnh} locale={contentLocale} />
                    </TableCell>
                    <TableCell className="px-6 py-4">
                      <FeatureCell
                        value={feature.competitor}
                        locale={contentLocale}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      </section>

      {/* Key Differences */}
      <section className="relative z-10 pb-20">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-semibold text-ui-12 text-center mb-10">
            {copy.keyDifferences}
          </h2>
          <div className="space-y-6">
            {data.keyDifferences.map((paragraph, index) => (
              <p key={index} className="text-ui-7 leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Comparison */}
      <section className="relative z-10 pb-20">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-semibold text-ui-12 text-center mb-10">
            {copy.pricingComparison}
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <Card size="compact" className="border-primary/30 bg-primary/5 p-6">
              <h3 className="text-lg font-semibold text-primary mb-3">
                NNH AI Studio
              </h3>
              <p className="text-ui-7 text-sm leading-relaxed">
                {data.nnhPricing}
              </p>
            </Card>
            <Card size="compact" className="p-6">
              <h3 className="text-lg font-semibold text-ui-12 mb-3">
                {data.competitor}
              </h3>
              <p className="text-ui-7 text-sm leading-relaxed">
                {data.competitorPricing}
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Who Should Choose */}
      <section className="relative z-10 pb-20">
        <div className="max-w-4xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Card size="compact" className="border-primary/30 bg-primary/5 p-6">
              <h2 className="text-xl font-semibold text-primary mb-4">
                {copy.whoShouldChooseNnh}
              </h2>
              <p className="text-ui-7 text-sm leading-relaxed">
                {data.whoShouldChooseNnh}
              </p>
            </Card>
            <Card size="compact" className="p-6">
              <h2 className="text-xl font-semibold text-ui-12 mb-4">
                {copy.whoShouldChooseCompetitorPrefix} {data.competitor}?
              </h2>
              <p className="text-ui-7 text-sm leading-relaxed">
                {data.whoShouldChooseCompetitor}
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="relative z-10 pb-20">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-semibold text-ui-12 text-center mb-10">
            {copy.faqTitle}
          </h2>
          <FaqList items={data.faqs} />
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 pb-24">
        <div className="max-w-4xl mx-auto px-6 relative">
          <div className="absolute inset-0 bg-gradient-to-t from-primary/10 via-transparent to-transparent rounded-3xl" />
          <div className="relative text-center py-16">
            <h2 className="text-3xl md:text-4xl font-semibold text-ui-12 mb-4">
              {copy.ctaTitle}
            </h2>
            <p className="text-ui-7 mb-8 max-w-xl mx-auto">
              {copy.ctaDescriptionPrefix} {data.competitor}{" "}
              {copy.ctaDescriptionSuffix}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button asChild size="lg">
                <Link href="/pricing">{copy.tryFree}</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/compare">{copy.viewAllComparisons}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
