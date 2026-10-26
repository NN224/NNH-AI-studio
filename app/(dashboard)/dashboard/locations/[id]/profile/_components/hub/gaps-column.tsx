import type React from "react";
import { AlertTriangle, Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type {
  ProfileCompleteness,
  ProfileField,
} from "@/lib/profile/completeness";

interface GapsColumnProps {
  completeness: ProfileCompleteness;
  onSelect: (field: ProfileField) => void;
}

/** Only what is missing, each with the action that opens the matching editor. */
export function GapsColumn({
  completeness,
  onSelect,
}: GapsColumnProps): React.JSX.Element {
  const t = useTranslations("profile_page");
  return (
    <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
      {completeness.gaps.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">
            {t("gaps_title")}
          </h2>
          {completeness.gaps.map((gap) => (
            <div
              key={gap.id}
              className="space-y-2 rounded-lg border border-warning-border/40 bg-warning-bg/10 p-3"
            >
              <p className="flex items-center gap-2 text-sm font-medium text-warning">
                <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
                {t(`gaps.${gap.id}.title`)}
              </p>
              <p className="text-sm text-muted-foreground">{t(gap.why)}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onSelect(gap.field)}
              >
                {t(`gaps.${gap.id}.action`)}
              </Button>
            </div>
          ))}
        </section>
      )}
      <section className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          {t("done_title")}
        </h2>
        <ul className="space-y-1.5">
          {completeness.done.map((id) => (
            <li
              key={id}
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <Check aria-hidden="true" className="size-4 text-success" />
              {t(`done.${id}`)}
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">{t("networks_note")}</p>
      </section>
    </aside>
  );
}
