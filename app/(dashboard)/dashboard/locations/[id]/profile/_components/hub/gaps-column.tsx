import type React from "react";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import type {
  ProfileCompleteness,
  ProfileGap,
} from "@/lib/profile/completeness";
import { GapCard } from "./gap-card";

interface GapsColumnProps {
  completeness: ProfileCompleteness;
  onSelect: (gap: ProfileGap) => void;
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
            <GapCard key={gap.id} gap={gap} onFix={onSelect} />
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
