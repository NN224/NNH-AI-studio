import type React from "react";
import { getTranslations } from "next-intl/server";
import { FlowDiagram } from "@/components/marketing/blueprint/flow-diagram";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { SectionHeader } from "@/components/marketing/blueprint/section-header";

export async function HowItWorks(): Promise<React.ReactElement> {
  const t = await getTranslations("home_v3.diagram");
  return (
    <SectionFrame
      index="03"
      grid
      className="flex flex-col gap-12 py-16 lg:py-24"
    >
      <SectionHeader
        eyebrow={t("eyebrow")}
        before={t("before")}
        accent={t("accent")}
      />
      <FlowDiagram
        boxes={[
          { title: t("google_title"), body: t("google_body") },
          { title: t("nnh_title"), body: t("nnh_body"), highlight: true },
          { title: t("you_title"), body: t("you_body") },
        ]}
      />
      <ul className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-foreground">
        {(["check_1", "check_2", "check_3"] as const).map((key) => (
          <li key={key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-success-bg"
            />
            {t(key)}
          </li>
        ))}
      </ul>
    </SectionFrame>
  );
}
