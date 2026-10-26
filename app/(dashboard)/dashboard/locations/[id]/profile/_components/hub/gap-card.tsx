import type React from "react";
import { AlertCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { ProfileGap } from "@/lib/profile/completeness";

interface GapCardProps {
  gap: ProfileGap;
  onFix: (gap: ProfileGap) => void;
}

/** One missing thing: what it is, why it matters, and the button that fixes it. */
export function GapCard({ gap, onFix }: GapCardProps): React.JSX.Element {
  const t = useTranslations("profile_page");
  return (
    <div className="space-y-2 rounded-lg border border-warning-border/40 bg-warning-bg/10 p-3">
      <p className="flex items-center gap-2 text-sm font-medium text-warning">
        <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
        {t(`gaps.${gap.id}.title`)}
      </p>
      <p className="text-sm text-muted-foreground">{t(gap.why)}</p>
      <Button variant="outline" size="sm" onClick={() => onFix(gap)}>
        {t(`gaps.${gap.id}.action`)}
      </Button>
    </div>
  );
}
