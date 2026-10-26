import type React from "react";
import { getTranslations } from "next-intl/server";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { SectionHeader } from "@/components/marketing/blueprint/section-header";
import { StepStrip } from "@/components/marketing/blueprint/step-strip";

export async function Steps(): Promise<React.ReactElement> {
  const t = await getTranslations("home_v3.steps");
  const steps = (["s1", "s2", "s3"] as const).map((k, i) => ({
    n: `0${i + 1}`,
    title: t(`${k}_title`),
    body: t(`${k}_body`),
    inset: t(`${k}_inset`),
  }));
  return (
    <SectionFrame index="04" className="flex flex-col gap-12 py-16 lg:py-24">
      <SectionHeader
        eyebrow={t("eyebrow")}
        before={t("before")}
        accent={t("accent")}
      />
      <StepStrip steps={steps} />
    </SectionFrame>
  );
}
