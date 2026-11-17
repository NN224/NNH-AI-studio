import { useTranslations } from "next-intl";
import { IconChip, type IconChipTone } from "@/components/ui/icon-chip";
import {
  BarChart3,
  MessageSquare,
  PenLine,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";

// One line per group of real tools in lib/ai/tools (reviews, posts, profile + attributes, analytics).
const CAPABILITIES: { key: string; Icon: LucideIcon; tone: IconChipTone }[] = [
  { key: "reviews", Icon: MessageSquare, tone: "warning" },
  { key: "posts", Icon: PenLine, tone: "info" },
  { key: "profile", Icon: SlidersHorizontal, tone: "success" },
  { key: "numbers", Icon: BarChart3, tone: "brand" },
];

export function CapabilitiesList(): React.JSX.Element {
  const t = useTranslations("agent");

  return (
    <section className="mt-8">
      <h3 dir="auto" className="text-xs font-medium text-ui-7">
        {t("can_do_title")}
      </h3>
      <ul className="mt-2 space-y-1.5">
        {CAPABILITIES.map(({ key, Icon, tone }) => (
          <li
            key={key}
            dir="auto"
            className="flex items-center gap-2 text-xs text-ui-6"
          >
            <IconChip icon={Icon} tone={tone} size="sm" />
            {t(`can_do_${key}`)}
          </li>
        ))}
      </ul>
    </section>
  );
}
