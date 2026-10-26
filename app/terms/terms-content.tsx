"use client";

import type { ReactElement } from "react";
import { useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { SiteFooter, SiteHeader } from "@/components/marketing";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { Button } from "@/components/ui/button";

type LegalSection = {
  id: string;
  titleKey: string;
  bodyKey?: string;
  introKey?: string;
  bulletKeys?: readonly string[];
  hasContactEmail?: boolean;
};

const TERMS_SECTIONS: readonly LegalSection[] = [
  {
    id: "s1",
    titleKey: "terms_section1_title",
    bodyKey: "terms_section1_content",
  },
  {
    id: "s2",
    titleKey: "terms_section2_title",
    bodyKey: "terms_section2_content",
  },
  {
    id: "s3",
    titleKey: "terms_section3_title",
    introKey: "terms_section3_intro",
    bulletKeys: [
      "terms_account_accurate",
      "terms_account_security",
      "terms_account_notify",
      "terms_account_responsible",
    ],
  },
  {
    id: "s4",
    titleKey: "terms_section4_title",
    introKey: "terms_section4_intro",
    bulletKeys: [
      "terms_use_laws",
      "terms_use_ip",
      "terms_use_malicious",
      "terms_use_unauthorized",
      "terms_use_spam",
    ],
  },
  {
    id: "s5",
    titleKey: "terms_section5_title",
    bodyKey: "terms_section5_content",
  },
  {
    id: "s6",
    titleKey: "terms_section6_title",
    bodyKey: "terms_section6_content",
  },
  {
    id: "s7",
    titleKey: "terms_section7_title",
    bodyKey: "terms_section7_content",
  },
  {
    id: "s8",
    titleKey: "terms_section8_title",
    bodyKey: "terms_section8_content",
  },
  {
    id: "s9",
    titleKey: "terms_section9_title",
    bodyKey: "terms_section9_content",
  },
  {
    id: "s10",
    titleKey: "terms_section10_title",
    bodyKey: "terms_section10_content",
  },
  {
    id: "s11",
    titleKey: "terms_section11_title",
    bodyKey: "terms_section11_content",
    hasContactEmail: true,
  },
];

export default function TermsContent(): ReactElement {
  const t = useTranslations("legal");
  const tb = useTranslations("blueprint_info");

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <SiteHeader />
      <main>
        <PageHero
          eyebrow={tb("terms_eyebrow")}
          before={tb("terms_before")}
          accent={tb("terms_accent")}
        >
          <p className="text-sm tabular-nums text-muted-foreground">
            {t("last_updated")}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/privacy">{t("privacy_policy")}</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/contact">{t("contact")}</Link>
            </Button>
          </div>
        </PageHero>

        <SectionFrame
          index="02"
          className="grid grid-cols-1 gap-10 py-16 lg:grid-cols-12 lg:items-start lg:py-24"
        >
          <aside className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-24 flex flex-col gap-4">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {tb("legal_contents")}
              </p>
              <nav className="flex flex-col border-t border-border">
                {TERMS_SECTIONS.map((section) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="border-b border-border py-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t(section.titleKey)}
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          <div className="lg:col-span-8 lg:border-s lg:border-border lg:ps-12">
            {TERMS_SECTIONS.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-24 border-b border-border py-8 first:pt-0 last:border-b-0 last:pb-0"
              >
                <h2 className="mb-4 text-xl font-semibold text-foreground">
                  {t(section.titleKey)}
                </h2>
                {section.bodyKey !== undefined ? (
                  <p className="leading-relaxed text-muted-foreground">
                    {t(section.bodyKey)}
                    {section.hasContactEmail === true ? (
                      <>
                        {" "}
                        <a
                          href="mailto:support@nnh.ae"
                          className="font-medium text-brand underline underline-offset-4 transition-colors hover:text-primary"
                        >
                          support@nnh.ae
                        </a>
                      </>
                    ) : null}
                  </p>
                ) : null}
                {section.introKey !== undefined ? (
                  <p className="mb-4 leading-relaxed text-muted-foreground">
                    {t(section.introKey)}
                  </p>
                ) : null}
                {section.bulletKeys !== undefined ? (
                  <ul className="list-disc space-y-2 ps-5 leading-relaxed text-muted-foreground">
                    {section.bulletKeys.map((bulletKey) => (
                      <li key={bulletKey}>{t(bulletKey)}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>
        </SectionFrame>
      </main>
      <SiteFooter />
    </div>
  );
}
