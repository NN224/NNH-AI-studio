import type React from "react";
import { getTranslations } from "next-intl/server";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { Eyebrow } from "@/components/marketing/blueprint/eyebrow";
import { Headline } from "@/components/marketing/blueprint/headline";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { PhoneScene } from "@/components/marketing/hero-v2/phone-scene";
import { Button } from "@/components/ui/button";
import { FlowCards } from "./flow-cards";

// The venue check is not in this hero (flow cards + phone already fill it); it lives on /tools/gbp-audit.
export async function Hero(): Promise<React.ReactElement> {
  const t = await getTranslations("home_v3");
  return (
    <SectionFrame
      index="01"
      grid
      className="grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-2 lg:gap-6 lg:py-24"
    >
      <div className="flex flex-col items-start gap-7">
        <Eyebrow>{t("hero.eyebrow")}</Eyebrow>
        <Headline
          as="h1"
          before={t("hero.before")}
          accent={t("hero.accent")}
          muted={t("hero.muted")}
        />
        <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
          {t("hero.description")}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild size="lg">
            <Link href="/signup">{t("start_free")}</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/pricing">{t("see_pricing")}</Link>
          </Button>
        </div>
        <FlowCards />
      </div>
      <PhoneScene />
    </SectionFrame>
  );
}
