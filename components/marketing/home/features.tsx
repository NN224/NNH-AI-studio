import type React from "react";
import { getTranslations } from "next-intl/server";
import { BarChart3, MessageSquareText, Newspaper } from "lucide-react";
import { HairlineColumns } from "@/components/marketing/blueprint/hairline-columns";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { SectionHeader } from "@/components/marketing/blueprint/section-header";

const ITEMS = [
  { key: "reviews", Icon: MessageSquareText },
  { key: "posts", Icon: Newspaper },
  { key: "profile", Icon: BarChart3 },
] as const;

export async function Features(): Promise<React.ReactElement> {
  const t = await getTranslations("home_v3.features");
  return (
    <SectionFrame index="02" className="flex flex-col gap-12 py-16 lg:py-24">
      <SectionHeader
        eyebrow={t("eyebrow")}
        before={t("before")}
        accent={t("accent")}
      />
      <HairlineColumns
        items={ITEMS.map(({ key, Icon }) => (
          <>
            <Icon
              className="size-6 text-primary"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <h3 className="text-xl font-semibold text-foreground">
              {t(`${key}_title`)}
            </h3>
            <p className="leading-relaxed text-muted-foreground">
              {t(`${key}_body`)}
            </p>
          </>
        ))}
      />
    </SectionFrame>
  );
}
