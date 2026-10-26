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

const PRIVACY_SECTIONS: readonly LegalSection[] = [
  {
    id: "s1",
    titleKey: "privacy_section1_title",
    bodyKey: "privacy_section1_content",
  },
  {
    id: "s2",
    titleKey: "privacy_section2_title",
    introKey: "privacy_section2_intro",
    bulletKeys: [
      "privacy_collect_account",
      "privacy_collect_google",
      "privacy_collect_business",
      "privacy_collect_usage",
    ],
  },
  {
    id: "s3",
    titleKey: "privacy_section3_title",
    introKey: "privacy_section3_intro",
    bulletKeys: [
      "privacy_use_provide",
      "privacy_use_sync",
      "privacy_use_ai",
      "privacy_use_notices",
      "privacy_use_respond",
    ],
  },
  {
    id: "s4",
    titleKey: "privacy_section4_title",
    bodyKey: "privacy_section4_content",
  },
  {
    id: "s5",
    titleKey: "privacy_section5_title",
    bodyKey: "privacy_section5_content",
  },
  {
    id: "s6",
    titleKey: "privacy_section6_title",
    bodyKey: "privacy_section6_content",
  },
  {
    id: "s7",
    titleKey: "privacy_section7_title",
    introKey: "privacy_section7_intro",
    bulletKeys: [
      "privacy_rights_access",
      "privacy_rights_correct",
      "privacy_rights_delete",
      "privacy_rights_export",
      "privacy_rights_withdraw",
    ],
  },
  {
    id: "s8",
    titleKey: "privacy_section8_title",
    bodyKey: "privacy_section8_content",
    hasContactEmail: true,
  },
];

export default function PrivacyContent(): ReactElement {
  const t = useTranslations("legal");
  const tb = useTranslations("blueprint_info");

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <SiteHeader />
      <main>
        <PageHero
          eyebrow={tb("privacy_eyebrow")}
          before={tb("privacy_before")}
          accent={tb("privacy_accent")}
        >
          <p className="text-sm tabular-nums text-muted-foreground">
            {t("last_updated")}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/terms">{t("terms_of_service")}</Link>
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
                {PRIVACY_SECTIONS.map((section) => (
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
            {PRIVACY_SECTIONS.map((section) => (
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
