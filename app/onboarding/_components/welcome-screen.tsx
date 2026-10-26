"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, Zap, Shield, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Eyebrow } from "@/components/marketing/blueprint/eyebrow";
import { Headline } from "@/components/marketing/blueprint/headline";
import { HairlineColumns } from "@/components/marketing/blueprint/hairline-columns";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { useTranslations } from "next-intl";

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

export function WelcomeScreen({
  onGetStarted,
}: WelcomeScreenProps): React.ReactElement {
  const t = useTranslations("onboarding");
  const tb = useTranslations("blueprint_access");

  const features = [
    {
      icon: Zap,
      titleKey: "welcome_feature_1_title",
      descKey: "welcome_feature_1_desc",
    },
    {
      icon: Sparkles,
      titleKey: "welcome_feature_2_title",
      descKey: "welcome_feature_2_desc",
    },
    {
      icon: Shield,
      titleKey: "welcome_feature_3_title",
      descKey: "welcome_feature_3_desc",
    },
  ];

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      aria-labelledby="welcome-title"
      className="min-h-dvh overflow-x-clip bg-background"
    >
      <SectionFrame
        grid
        className="flex min-h-dvh flex-col items-center justify-center gap-8 py-16 text-center"
      >
        <Image
          src="/nnh-logo.png"
          alt="NNH AI Studio"
          width={56}
          height={56}
          className="size-14"
        />
        <Eyebrow>{tb("onboarding.eyebrow")}</Eyebrow>
        <div id="welcome-title">
          <Headline
            as="h1"
            before={tb("onboarding.before")}
            accent={tb("onboarding.accent")}
            className="max-w-3xl lg:text-6xl xl:text-6xl"
          />
        </div>
        <p className="max-w-lg text-lg text-muted-foreground">
          {t("welcome_subtitle") ||
            "Your AI-powered assistant for managing Google Business Profile reviews and more."}
        </p>

        <HairlineColumns
          framed
          className="w-full max-w-4xl text-start"
          items={features.map((feature) => {
            const Icon = feature.icon;
            return (
              <>
                <Icon className="size-5 text-primary" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-foreground">
                  {t(feature.titleKey) || feature.titleKey}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t(feature.descKey) || feature.descKey}
                </p>
              </>
            );
          })}
        />

        <Button onClick={onGetStarted} size="lg">
          {t("welcome_get_started") || "Get Started"}
          <ArrowRight
            className="ms-2 size-5 rtl:rotate-180"
            aria-hidden="true"
          />
        </Button>

        <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <Shield className="size-4" aria-hidden="true" />
            {t("welcome_badge_secure") || "Secure"}
          </li>
          <li className="flex items-center gap-1.5">
            <Zap className="size-4" aria-hidden="true" />
            {t("welcome_badge_fast") || "Fast Setup"}
          </li>
          <li className="flex items-center gap-1.5">
            <Star className="size-4" aria-hidden="true" />
            {t("welcome_badge_free") || "Free Trial"}
          </li>
        </ul>
      </SectionFrame>
    </motion.main>
  );
}
