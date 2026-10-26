import type { Metadata } from "next";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteFooter, SiteHeader } from "@/components/marketing";
import { CtaCircle } from "@/components/marketing/blueprint/cta-circle";
import { Faq } from "@/components/marketing/home/faq";
import { Features } from "@/components/marketing/home/features";
import { Hero } from "@/components/marketing/home/hero";
import { HowItWorks } from "@/components/marketing/home/how-it-works";
import { PricingStrip } from "@/components/marketing/home/pricing-strip";
import { Steps } from "@/components/marketing/home/steps";
import { JsonLd } from "@/components/seo/json-ld";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/", locale);

  return {
    title: t("home_title"),
    description: t("home_description"),
    alternates,
    openGraph: {
      title: t("home_title"),
      description: t("home_description"),
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
  };
}

export default async function HomePage(): Promise<React.ReactElement> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/", locale);

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    inLanguage: locale,
    name: t("site_name"),
    url: alternates.canonical,
  };

  const softwareSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    inLanguage: locale,
    name: t("site_name"),
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    offers: [
      {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        name: "Free",
        description: "1 location, 15 AI replies per month",
      },
      {
        "@type": "Offer",
        price: "19",
        priceCurrency: "USD",
        name: "Pro",
        description: "First location $19/mo, $12 each extra location",
      },
    ],
    description: t("home_description"),
  };

  const th = await getTranslations("home_v3");

  return (
    <main className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <JsonLd data={websiteSchema} />
      <JsonLd data={softwareSchema} />
      <SiteHeader />
      <Hero />
      <Features />
      <HowItWorks />
      <Steps />
      <PricingStrip />
      <Faq />
      <CtaCircle
        index="07"
        eyebrow={th("cta.eyebrow")}
        before={th("cta.before")}
        accent={th("cta.accent")}
        body={th("cta.body")}
      >
        <Button asChild size="lg">
          <Link href="/signup">{th("start_free")}</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/pricing">{th("see_pricing")}</Link>
        </Button>
      </CtaCircle>
      <SiteFooter />
    </main>
  );
}
