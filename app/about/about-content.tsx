"use client";

import type React from "react";
import { Globe, Shield, Zap } from "lucide-react";
import { useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { SiteFooter, SiteHeader } from "@/components/marketing";
import { CtaCircle } from "@/components/marketing/blueprint/cta-circle";
import { HairlineColumns } from "@/components/marketing/blueprint/hairline-columns";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { SectionHeader } from "@/components/marketing/blueprint/section-header";
import { SocialButton } from "@/components/marketing/social-button";
import { Button } from "@/components/ui/button";

const VALUES = [
  {
    titleKey: "value_innovation",
    descKey: "value_innovation_desc",
    Icon: Zap,
  },
  {
    titleKey: "value_trust",
    descKey: "value_trust_desc",
    Icon: Shield,
  },
  {
    titleKey: "value_simplicity",
    descKey: "value_simplicity_desc",
    Icon: Globe,
  },
] as const;

export default function AboutContent(): React.ReactElement {
  const t = useTranslations("about");
  const tb = useTranslations("blueprint_info");

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <SiteHeader />
      <main>
        <PageHero
          eyebrow={tb("about_hero_eyebrow")}
          before={tb("about_hero_before")}
          accent={tb("about_hero_accent")}
          description={t("hero_description")}
        />

        <SectionFrame
          index="02"
          className="grid grid-cols-1 gap-10 py-16 lg:grid-cols-12 lg:items-start lg:py-24"
        >
          <div className="lg:col-span-5">
            <SectionHeader
              eyebrow={tb("about_mission_eyebrow")}
              before={tb("about_mission_before")}
              accent={tb("about_mission_accent")}
            />
          </div>
          <div className="flex flex-col gap-4 border-t border-border pt-8 lg:col-span-7 lg:border-s lg:border-t-0 lg:ps-12 lg:pt-2">
            <h3 className="text-xl font-semibold text-foreground">
              {t("mission_title")}
            </h3>
            <p className="text-lg leading-relaxed text-muted-foreground">
              {t("mission_description")}
            </p>
          </div>
        </SectionFrame>

        <SectionFrame
          index="03"
          className="flex flex-col gap-12 py-16 lg:py-24"
        >
          <SectionHeader
            eyebrow={tb("about_values_eyebrow")}
            before={tb("about_values_before")}
            accent={tb("about_values_accent")}
          />
          <HairlineColumns
            items={VALUES.map(({ titleKey, descKey, Icon }) => (
              <>
                <Icon
                  className="size-6 text-primary"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <h3 className="text-xl font-semibold text-foreground">
                  {t(titleKey)}
                </h3>
                <p className="leading-relaxed text-muted-foreground">
                  {t(descKey)}
                </p>
              </>
            ))}
          />
        </SectionFrame>

        <CtaCircle
          index="04"
          eyebrow={tb("about_cta_eyebrow")}
          before={tb("about_cta_before")}
          accent={tb("about_cta_accent")}
          body={t("cta_description")}
        >
          <Button asChild size="lg">
            <Link href="/signup">{t("cta_get_started")}</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/contact">{t("cta_contact")}</Link>
          </Button>
          <SocialButton
            network="linkedin"
            label={t("cta_linkedin")}
            size="lg"
          />
          <SocialButton
            network="instagram"
            label={t("cta_instagram")}
            size="lg"
          />
        </CtaCircle>
      </main>
      <SiteFooter />
    </div>
  );
}
