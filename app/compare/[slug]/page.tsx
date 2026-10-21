import type { Metadata } from "next";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import { getCompareUiCopy } from "@/lib/compare-ui";
import { getAllComparisonSlugs, getComparisonBySlug } from "../comparisons";
import type { FeatureRating } from "../comparisons";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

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

function FeatureCell({
  value,
  locale,
}: {
  value: FeatureRating;
  locale: "en" | "ar";
}): React.ReactElement {
  const copy = getCompareUiCopy(locale);

  if (value === "yes") {
    return (
      <span className="inline-flex items-center gap-1.5 text-emerald-400">
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
        {copy.yes}
      </span>
    );
  }
  if (value === "no") {
    return (
      <span className="inline-flex items-center gap-1.5 text-red-400">
        <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
        {copy.no}
      </span>
    );
  }
  if (value === "partial") {
    return (
      <span className="inline-flex items-center gap-1.5 text-amber-400">
        <svg className="h-5 w-5" fill="none" viewBox="0 0 20 20">
          <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="2" />
          <path
            d="M6 10h8"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        {copy.partial}
      </span>
    );
  }
  if (value === "coming-soon") {
    return (
      <span className="inline-flex items-center gap-1.5 text-blue-400">
        <svg className="h-5 w-5" fill="none" viewBox="0 0 20 20">
          <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="2" />
          <path
            d="M10 6v4l3 3"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        {copy.comingSoon}
      </span>
    );
  }
  return <span className="text-zinc-300 text-sm">{value}</span>;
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
    <main className="min-h-screen bg-[#020202] text-zinc-300 selection:bg-primary/20 selection:text-orange-200 relative overflow-x-hidden">
      <JsonLd data={comparisonSchema} />
      <JsonLd data={faqSchema} />

      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 blur-[120px] rounded-full opacity-40" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[400px] bg-blue-900/5 blur-[120px] rounded-full opacity-20" />
      </div>
      <div className="fixed inset-0 z-0 bg-grid-pattern opacity-[0.03] pointer-events-none" />

      <SiteHeader />

      {/* Breadcrumb */}
      <nav className="relative z-10 pt-28 pb-4">
        <div className="max-w-5xl mx-auto px-6">
          <ol className="flex items-center gap-2 text-sm text-zinc-500">
            <li>
              <Link href="/" className="hover:text-zinc-300 transition-colors">
                {copy.home}
              </Link>
            </li>
            <li>/</li>
            <li>
              <Link
                href="/compare"
                className="hover:text-zinc-300 transition-colors"
              >
                {copy.compare}
              </Link>
            </li>
            <li>/</li>
            <li className="text-zinc-300">
              NNH AI Studio vs {data.competitor}
            </li>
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
              <span className="text-sm font-medium text-white">
                NNH AI Studio
              </span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-2xl font-bold text-zinc-500">VS</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-lg">
                {data.competitor.charAt(0)}
              </div>
              <span className="text-sm font-medium text-white">
                {data.competitor}
              </span>
            </div>
          </div>

          <h1 className="text-3xl md:text-5xl font-semibold text-white tracking-tight mb-6">
            NNH AI Studio vs {data.competitor}
          </h1>
          <p className="text-lg text-zinc-400 max-w-2xl mx-auto">
            {data.heroSubtitle}
          </p>
        </div>
      </section>

      {/* Feature Comparison Table */}
      <section className="relative z-10 pb-20">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-semibold text-white text-center mb-10">
            {copy.featureComparison}
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-zinc-800">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/80">
                  <th className="text-left py-4 px-6 text-sm font-medium text-zinc-400 w-[40%]">
                    {copy.feature}
                  </th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-primary w-[30%]">
                    NNH AI Studio
                  </th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-zinc-400 w-[30%]">
                    {data.competitor}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.features.map((feature, index) => (
                  <tr
                    key={feature.name}
                    className={`border-b border-zinc-800/50 ${index % 2 === 0 ? "bg-zinc-900/30" : "bg-transparent"}`}
                  >
                    <td className="py-4 px-6 text-sm font-medium text-white">
                      {feature.name}
                    </td>
                    <td className="py-4 px-6">
                      <FeatureCell value={feature.nnh} locale={contentLocale} />
                    </td>
                    <td className="py-4 px-6">
                      <FeatureCell
                        value={feature.competitor}
                        locale={contentLocale}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Key Differences */}
      <section className="relative z-10 pb-20">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-semibold text-white text-center mb-10">
            {copy.keyDifferences}
          </h2>
          <div className="space-y-6">
            {data.keyDifferences.map((paragraph, index) => (
              <p key={index} className="text-zinc-400 leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Comparison */}
      <section className="relative z-10 pb-20">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-semibold text-white text-center mb-10">
            {copy.pricingComparison}
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6">
              <h3 className="text-lg font-semibold text-primary mb-3">
                NNH AI Studio
              </h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                {data.nnhPricing}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
              <h3 className="text-lg font-semibold text-white mb-3">
                {data.competitor}
              </h3>
              <p className="text-zinc-400 text-sm leading-relaxed">
                {data.competitorPricing}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Who Should Choose */}
      <section className="relative z-10 pb-20">
        <div className="max-w-4xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6">
              <h2 className="text-xl font-semibold text-primary mb-4">
                {copy.whoShouldChooseNnh}
              </h2>
              <p className="text-zinc-400 text-sm leading-relaxed">
                {data.whoShouldChooseNnh}
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
              <h2 className="text-xl font-semibold text-white mb-4">
                {copy.whoShouldChooseCompetitorPrefix} {data.competitor}?
              </h2>
              <p className="text-zinc-400 text-sm leading-relaxed">
                {data.whoShouldChooseCompetitor}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="relative z-10 pb-20">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-semibold text-white text-center mb-10">
            {copy.faqTitle}
          </h2>
          <div className="space-y-4">
            {data.faqs.map((faq, index) => (
              <details
                key={index}
                className="group rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden"
              >
                <summary className="flex items-center justify-between cursor-pointer px-6 py-4 text-white font-medium hover:bg-zinc-900/80 transition-colors">
                  {faq.question}
                  <svg
                    className="h-5 w-5 text-zinc-500 transition-transform group-open:rotate-180 shrink-0 ml-4"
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
                <div className="px-6 pb-4 text-sm text-zinc-400 leading-relaxed">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 pb-24">
        <div className="max-w-4xl mx-auto px-6 relative">
          <div className="absolute inset-0 bg-gradient-to-t from-primary/10 via-transparent to-transparent rounded-3xl" />
          <div className="relative text-center py-16">
            <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">
              {copy.ctaTitle}
            </h2>
            <p className="text-zinc-400 mb-8 max-w-xl mx-auto">
              {copy.ctaDescriptionPrefix} {data.competitor}{" "}
              {copy.ctaDescriptionSuffix}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/pricing"
                className="inline-flex items-center justify-center rounded-full bg-primary px-8 py-3 text-sm font-medium text-white transition-all hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/25"
              >
                {copy.tryFree}
              </Link>
              <Link
                href="/compare"
                className="inline-flex items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/50 px-8 py-3 text-sm font-medium text-zinc-300 transition-all hover:bg-zinc-800 hover:border-zinc-600"
              >
                {copy.viewAllComparisons}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
