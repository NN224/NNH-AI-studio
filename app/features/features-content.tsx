"use client";

import type React from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Button } from "@/components/ui/button";
import { SiteHeader, SiteFooter } from "@/components/marketing";
import { CtaCircle } from "@/components/marketing/blueprint/cta-circle";
import { HairlineColumns } from "@/components/marketing/blueprint/hairline-columns";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { SectionHeader } from "@/components/marketing/blueprint/section-header";
import {
  MessageSquare,
  MapPin,
  Star,
  Search,
  Clock,
  Bot,
  TrendingUp,
  Camera,
  Calendar,
  Bell,
  Check,
} from "lucide-react";
import { useTranslations } from "next-intl";

export default function FeaturesContent(): React.ReactElement {
  const t = useTranslations("features");
  const tb = useTranslations("blueprint_sales");
  const th = useTranslations("home_v3");

  const mainFeatures = [
    {
      icon: MessageSquare,
      title: t("main_ai_title"),
      description: t("main_ai_desc"),
      benefits: [
        t("main_ai_b1"),
        t("main_ai_b2"),
        t("main_ai_b3"),
        t("main_ai_b4"),
      ],
    },
    {
      icon: MapPin,
      title: t("main_multiloc_title"),
      description: t("main_multiloc_desc"),
      benefits: [
        t("main_multiloc_b1"),
        t("main_multiloc_b2"),
        t("main_multiloc_b3"),
        t("main_multiloc_b4"),
      ],
    },
  ];

  const additionalFeatures = [
    {
      icon: Star,
      title: t("add_review_title"),
      description: t("add_review_desc"),
    },
    {
      icon: Camera,
      title: t("add_photo_title"),
      description: t("add_photo_desc"),
    },
    {
      icon: Calendar,
      title: t("add_post_title"),
      description: t("add_post_desc"),
    },
    {
      icon: TrendingUp,
      title: t("add_analytics_title"),
      description: t("add_analytics_desc"),
    },
    {
      icon: Bell,
      title: t("add_alerts_title"),
      description: t("add_alerts_desc"),
    },
    {
      icon: Search,
      title: t("add_audit_title"),
      description: t("add_audit_desc"),
    },
    {
      icon: Bot,
      title: t("add_assistant_title"),
      description: t("add_assistant_desc"),
    },
    {
      icon: Clock,
      title: t("add_hours_title"),
      description: t("add_hours_desc"),
    },
  ];

  const rows = [
    additionalFeatures.slice(0, 3),
    additionalFeatures.slice(3, 6),
    additionalFeatures.slice(6),
  ];

  return (
    <main className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <SiteHeader />

      <PageHero
        eyebrow={t("badge")}
        before={t("hero_title_line1")}
        accent={t("hero_title_line2")}
        description={t("hero_description")}
      >
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild size="lg">
            <Link href="/signup">{t("cta_trial")}</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/pricing">{t("cta_pricing")}</Link>
          </Button>
        </div>
      </PageHero>

      <SectionFrame index="02" className="flex flex-col gap-12 py-16 lg:py-24">
        <SectionHeader
          eyebrow={tb("features_main_eyebrow")}
          accent={tb("features_main_accent")}
        />
        <HairlineColumns
          columns={2}
          framed
          items={mainFeatures.map((feature) => (
            <>
              <feature.icon
                className="size-6 text-primary"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h3 className="text-2xl font-semibold text-foreground">
                {feature.title}
              </h3>
              <p className="leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
              <ul className="mt-2 flex flex-col gap-2">
                {feature.benefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-center gap-2 rounded-sm border border-dashed border-border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <Check
                      className="size-4 shrink-0 text-success"
                      aria-hidden="true"
                    />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </>
          ))}
        />
      </SectionFrame>

      <SectionFrame index="03" className="flex flex-col gap-12 py-16 lg:py-24">
        <SectionHeader
          eyebrow={tb("features_more_eyebrow")}
          accent={t("more_title")}
        />
        <div className="border-y border-border">
          {rows.map((row) => (
            <HairlineColumns
              key={row[0]?.title}
              className="[&:not(:first-child)]:border-t [&:not(:first-child)]:border-border md:py-8"
              items={row.map((feature) => (
                <>
                  <feature.icon
                    className="size-6 text-primary"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <h3 className="text-xl font-semibold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </>
              ))}
            />
          ))}
        </div>
      </SectionFrame>

      <CtaCircle
        index="04"
        eyebrow={th("cta.eyebrow")}
        accent={t("cta_ready_title")}
        body={t("cta_ready_desc")}
      >
        <Button asChild size="lg">
          <Link href="/signup">{t("cta_trial")}</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/pricing">{t("cta_pricing")}</Link>
        </Button>
      </CtaCircle>

      <SiteFooter />
    </main>
  );
}
