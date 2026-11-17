import type React from "react";
import {
  ChevronDown,
  Clock,
  FileText,
  Image as ImageIcon,
  Images,
  type LucideIcon,
  MapPin,
  Share2,
  Store,
  Tags,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IconChip } from "@/components/ui/icon-chip";
import { cn } from "@/lib/utils";
import { SECTION_ORDER, type SectionKey } from "./sections";

const SECTION_ICON: Readonly<Record<SectionKey, LucideIcon>> = {
  "basic-info": Store,
  hours: Clock,
  description: FileText,
  location: MapPin,
  branding: ImageIcon,
  photos: Images,
  social: Share2,
  attributes: Tags,
};

interface DetailsAccordionProps {
  open: SectionKey | null;
  onToggle: (key: SectionKey) => void;
  gapCounts: Partial<Record<SectionKey, number>>;
  /** Set attributes and gallery photos, for the two rows whose status is a count. */
  attributeCount: number;
  photoCount: number;
  renderSection: (key: SectionKey) => React.ReactNode;
}

/** Every existing editor as a collapsed row with a one-line status; the row ids are the old deep-link ids. */
export function DetailsAccordion({
  open,
  onToggle,
  gapCounts,
  attributeCount,
  photoCount,
  renderSection,
}: DetailsAccordionProps): React.JSX.Element {
  const t = useTranslations("profile_page");
  const statusOf = (key: SectionKey): string => {
    const gaps = gapCounts[key] ?? 0;
    if (gaps > 0) return t("status_gaps", { count: gaps });
    if (key === "attributes")
      return t("status_attributes", { count: attributeCount });
    if (key === "photos") return t("status_photos", { count: photoCount });
    return t("status_ok");
  };
  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold text-foreground">
        {t("details_title")}
      </h2>
      <Card size="compact" className="gap-0 divide-y divide-border/60 p-0">
        {SECTION_ORDER.map((key) => {
          const expanded = open === key;
          const warn = (gapCounts[key] ?? 0) > 0;
          return (
            <div key={key} id={key} className="scroll-mt-6">
              <Button
                type="button"
                variant="ghost"
                size="auto"
                aria-expanded={expanded}
                onClick={() => onToggle(key)}
                className="w-full justify-between rounded-none px-4 py-3 text-start"
              >
                <span className="flex items-center gap-3">
                  {/* Green when the section is complete, amber when something is missing. */}
                  <IconChip
                    icon={SECTION_ICON[key]}
                    tone={warn ? "warning" : "success"}
                    size="sm"
                  />
                  <span className="flex flex-col items-start gap-0.5">
                    <span className="text-sm font-medium text-foreground">
                      {t(`sections.${key}`)}
                    </span>
                    <span
                      className={cn(
                        "text-xs",
                        warn ? "text-warning" : "text-muted-foreground",
                      )}
                    >
                      {statusOf(key)}
                    </span>
                  </span>
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn(
                    "size-4 text-muted-foreground transition-transform",
                    expanded && "rotate-180",
                  )}
                />
              </Button>
              {expanded && (
                <div className="px-4 pb-4">{renderSection(key)}</div>
              )}
            </div>
          );
        })}
      </Card>
    </section>
  );
}
