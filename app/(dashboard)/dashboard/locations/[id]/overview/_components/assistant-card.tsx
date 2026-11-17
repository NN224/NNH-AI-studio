import type React from "react";
import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { AssistantTopic } from "@/lib/overview/hub-verdicts";
import { OverviewCard } from "./overview-card";

interface AssistantCardProps {
  href: string;
  topic: AssistantTopic;
  counts: { unreplied: number; unrepliedLowStar: number };
  /** AI replies left this month; null on plans without a limit. */
  quota: { remaining: number; limit: number } | null;
}

export function AssistantCard({
  href,
  topic,
  counts,
  quota,
}: AssistantCardProps): React.JSX.Element {
  const t = useTranslations("overview_hub");
  const message = t(`assistant_${topic}_message`, {
    count: counts.unreplied,
    low: counts.unrepliedLowStar,
  });
  const chips = [t(`assistant_${topic}_chip`), t("assistant_chip_post")];

  return (
    <OverviewCard
      icon={Sparkles}
      tone="brand"
      title={t("assistant_title")}
      buttonLabel={t("assistant_button")}
      href={href}
    >
      <div className="flex items-start gap-2">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ui-3 text-brand">
          <Sparkles className="size-4" aria-hidden="true" />
        </span>
        <p className="rounded-xl bg-ui-2 px-3 py-2 text-sm">{message}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <Button
            key={chip}
            asChild
            variant="outline"
            size="sm"
            className="h-auto whitespace-normal py-1.5 text-start"
          >
            <Link href={`${href}?prompt=${encodeURIComponent(chip)}`}>
              {chip}
            </Link>
          </Button>
        ))}
      </div>
      {quota !== null ? (
        <p className="text-xs text-muted-foreground">
          {t("assistant_quota", quota)}
        </p>
      ) : null}
    </OverviewCard>
  );
}
