import type { Metadata } from "next";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { CtaCircle } from "@/components/marketing/blueprint/cta-circle";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { SectionHeader } from "@/components/marketing/blueprint/section-header";
import { HairlineRows } from "@/components/marketing/blueprint/hairline-rows";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import { SplitSection } from "@/components/marketing/blueprint/split-section";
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
  const tb = await getTranslations("blueprint_sales");
  const th = await getTranslations("home_v3.cta");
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

  const toolLabel = formatAlternativeLabel(data.tool, contentLocale);
  // The tool name is the one orange phrase of the title; when the title does not contain it the whole title is.
  const at = data.heroTitle.indexOf(data.tool);
  const titleParts =
    at >= 0
      ? {
          before: data.heroTitle.slice(0, at).trim(),
          accent: data.tool,
          after: data.heroTitle.slice(at + data.tool.length).trim(),
        }
      : { before: "", accent: data.heroTitle, after: "" };

  return (
    <main className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <JsonLd data={pageSchema} />
      <JsonLd data={softwareSchema} />
      <SiteHeader />

      <PageHero
        crumbs={[
          { label: copy.home, href: "/" },
          { label: copy.compare, href: "/compare" },
          { label: toolLabel },
        ]}
        eyebrow={toolLabel}
        before={titleParts.before === "" ? undefined : titleParts.before}
        accent={titleParts.accent}
        after={titleParts.after === "" ? undefined : titleParts.after}
        description={data.heroSubtitle}
      >
        <Button asChild size="lg">
          <Link href="/pricing">{copy.ctaPrimary}</Link>
        </Button>
      </PageHero>

      <SplitSection
        index="02"
        eyebrow={tb("alt_why_eyebrow")}
        accent={formatAlternativeTemplate(copy.whySwitch, data.tool)}
      >
        <div className="flex flex-col gap-6">
          {data.whySwitch.map((paragraph, index) => (
            <p key={index} className="leading-relaxed text-muted-foreground">
              {paragraph}
            </p>
          ))}
        </div>
      </SplitSection>

      <SectionFrame index="03" className="flex flex-col gap-12 py-16 lg:py-24">
        <div className="flex flex-col gap-4">
          <SectionHeader
            eyebrow={tb("alt_features_eyebrow")}
            accent={copy.topFeaturesTitle}
          />
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {copy.topFeaturesDescription}
          </p>
        </div>
        <HairlineRows
          rows={data.topFeatures.map((feature) => ({
            title: feature.name,
            body: feature.description,
          }))}
        />
      </SectionFrame>

      <SplitSection
        index="04"
        eyebrow={tb("compare_pricing_eyebrow")}
        accent={formatAlternativeTemplate(copy.pricingComparison, data.tool)}
      >
        <p className="leading-relaxed text-muted-foreground">
          {data.pricingComparison}
        </p>
      </SplitSection>

      <CtaCircle
        index="05"
        eyebrow={th("eyebrow")}
        accent={data.ctaText}
        body={`${copy.ctaDescriptionPrefix} ${data.tool}${copy.ctaDescriptionSuffix}`}
      >
        <Button asChild size="lg">
          <Link href="/pricing">{copy.ctaPrimary}</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/compare">{copy.viewAllComparisons}</Link>
        </Button>
      </CtaCircle>

      <SiteFooter />
    </main>
  );
}
