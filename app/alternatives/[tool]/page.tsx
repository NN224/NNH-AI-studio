import type { Metadata } from "next";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { JsonLd } from "@/components/seo/json-ld";
import {
  formatAlternativeLabel,
  formatAlternativeTemplate,
  getAlternativesUiCopy,
} from "@/lib/alternatives-ui";
import { getAllAlternativeSlugs, getAlternativeBySlug } from "../alternatives";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

interface PageProps {
  params: Promise<{ tool: string }>;
}

export async function generateStaticParams(): Promise<{ tool: string }[]> {
  return getAllAlternativeSlugs().map((tool) => ({ tool }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { tool } = await params;
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const data = getAlternativeBySlug(tool, locale === "ar" ? "ar" : "en");
  if (!data) return {};

  const title = t("alternatives_slug_title", { tool: data.tool });
  const description = t("alternatives_slug_description", { tool: data.tool });
  const alternates = buildAlternates(`/alternatives/${tool}`, locale);

  return {
    title,
    description,
    keywords: [
      `${data.tool} alternative`,
      `best ${data.tool} alternative`,
      `${data.tool} replacement`,
      "local SEO tool",
      "GBP management",
      "AI review responses",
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

export default async function AlternativePage({
  params,
}: PageProps): Promise<React.ReactElement> {
  const { tool } = await params;
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const contentLocale = locale === "ar" ? "ar" : "en";
  const copy = getAlternativesUiCopy(contentLocale);
  const data = getAlternativeBySlug(tool, contentLocale);

  if (!data) {
    notFound();
  }

  const title = t("alternatives_slug_title", { tool: data.tool });
  const description = t("alternatives_slug_description", { tool: data.tool });
  const alternates = buildAlternates(`/alternatives/${tool}`, locale);

  const pageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    inLanguage: locale,
    name: title,
    description,
    url: alternates.canonical,
  };

  const softwareSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    inLanguage: locale,
    name: "NNH AI Studio",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: {
      "@type": "Offer",
      price: "19",
      priceCurrency: "USD",
      description:
        contentLocale === "ar"
          ? "السعر الأساسي الشهري"
          : "Starting price per month",
    },
    description: `${copy.schemaDescriptionPrefix} ${data.tool} ${copy.schemaDescriptionSuffix}`,
  };

  return (
    <main className="min-h-screen bg-[#020202] text-zinc-300 selection:bg-primary/20 selection:text-orange-200 relative overflow-x-hidden">
      <JsonLd data={pageSchema} />
      <JsonLd data={softwareSchema} />

      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 blur-[120px] rounded-full opacity-40" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[400px] bg-blue-900/5 blur-[120px] rounded-full opacity-20" />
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
              {formatAlternativeLabel(data.tool, contentLocale)}
            </li>
          </ol>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 pb-16 pt-8">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <span className="inline-block px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium mb-6">
            {formatAlternativeLabel(data.tool, contentLocale)}
          </span>
          <h1 className="text-3xl md:text-5xl font-semibold text-white tracking-tight mb-6">
            {data.heroTitle}
          </h1>
          <p className="text-lg text-zinc-400 max-w-2xl mx-auto mb-8">
            {data.heroSubtitle}
          </p>
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center rounded-full bg-primary px-8 py-3 text-sm font-medium text-white transition-all hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/25"
          >
            {copy.ctaPrimary}
          </Link>
        </div>
      </section>

      {/* Why Switch Section */}
      <section className="relative z-10 pb-20">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-semibold text-white text-center mb-10">
            {formatAlternativeTemplate(copy.whySwitch, data.tool)}
          </h2>
          <div className="space-y-6">
            {data.whySwitch.map((paragraph, index) => (
              <p key={index} className="text-zinc-400 leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Top Features */}
      <section className="relative z-10 pb-20">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-semibold text-white text-center mb-4">
            {copy.topFeaturesTitle}
          </h2>
          <p className="text-zinc-400 text-center mb-10 max-w-2xl mx-auto">
            {copy.topFeaturesDescription}
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.topFeatures.map((feature) => (
              <div
                key={feature.name}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 transition-all hover:border-zinc-700"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary mb-4">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <h3 className="text-base font-semibold text-white mb-2">
                  {feature.name}
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Comparison */}
      <section className="relative z-10 pb-20">
        <div className="max-w-3xl mx-auto px-6">
          <h2 className="text-2xl md:text-3xl font-semibold text-white text-center mb-10">
            {formatAlternativeTemplate(copy.pricingComparison, data.tool)}
          </h2>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8">
            <p className="text-zinc-400 leading-relaxed">
              {data.pricingComparison}
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 pb-24">
        <div className="max-w-4xl mx-auto px-6 relative">
          <div className="absolute inset-0 bg-gradient-to-t from-primary/10 via-transparent to-transparent rounded-3xl" />
          <div className="relative text-center py-16">
            <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4">
              {data.ctaText}
            </h2>
            <p className="text-zinc-400 mb-8 max-w-xl mx-auto">
              {copy.ctaDescriptionPrefix} {data.tool}
              {copy.ctaDescriptionSuffix}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/pricing"
                className="inline-flex items-center justify-center rounded-full bg-primary px-8 py-3 text-sm font-medium text-white transition-all hover:bg-primary/90 hover:shadow-lg hover:shadow-primary/25"
              >
                {copy.ctaPrimary}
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
