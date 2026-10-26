import type { Metadata } from "next";
import type React from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { SiteFooter, SiteHeader } from "@/components/marketing";
import { HairlineFaq } from "@/components/marketing/blueprint/hairline-faq";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import { SplitSection } from "@/components/marketing/blueprint/split-section";
import { JsonLd } from "@/components/seo/json-ld";
import { buildAlternates } from "@/lib/i18n/site-locale";
import type { Locale } from "@/lib/i18n/locale";

// Question count per group; the texts live in messages under faq_page (g<group>_q<n>).
const GROUP_SIZES = [5, 5, 6, 3];

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("seo");
  const alternates = buildAlternates("/faq", locale);

  return {
    title: t("faq_title"),
    description: t("faq_description"),
    alternates,
    openGraph: {
      title: t("faq_title"),
      description: t("faq_description"),
      url: alternates.canonical,
      type: "website",
      locale: locale === "ar" ? "ar_AE" : "en_US",
      alternateLocale: locale === "ar" ? "en_US" : "ar_AE",
    },
  };
}

export default async function FaqPage(): Promise<React.ReactElement> {
  const t = await getTranslations("faq_page");
  const groups = GROUP_SIZES.map((size, g) => ({
    index: g + 1,
    items: Array.from({ length: size }, (_, n) => ({
      question: t(`g${g + 1}_q${n + 1}`),
      answer: t(`g${g + 1}_a${n + 1}`),
    })),
  }));
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: groups.flatMap((group) =>
      group.items.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    ),
  };

  return (
    <main className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <JsonLd data={faqSchema} />
      <SiteHeader />
      <PageHero
        eyebrow={t("eyebrow")}
        before={t("hero_before")}
        accent={t("hero_accent")}
        description={t("hero_description")}
      />
      {groups.map((group) => (
        <SplitSection
          key={group.index}
          index={String(group.index + 1).padStart(2, "0")}
          eyebrow={t(`g${group.index}_eyebrow`)}
          before={t(`g${group.index}_before`)}
          accent={t(`g${group.index}_accent`)}
        >
          <HairlineFaq items={group.items} />
        </SplitSection>
      ))}
      <SiteFooter />
    </main>
  );
}
