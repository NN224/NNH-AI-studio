import { useTranslations } from "next-intl";
import {
  BarChart3,
  MessageSquare,
  PenLine,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";

// One line per group of real tools in lib/ai/tools (reviews, posts, profile + attributes, analytics).
const CAPABILITIES: { key: string; Icon: LucideIcon }[] = [
  { key: "reviews", Icon: MessageSquare },
  { key: "posts", Icon: PenLine },
  { key: "profile", Icon: SlidersHorizontal },
  { key: "numbers", Icon: BarChart3 },
];

export function CapabilitiesList(): React.JSX.Element {
  const t = useTranslations("agent");

  return (
    <section className="mt-8">
      <h3 dir="auto" className="text-xs font-medium text-ui-7">
        {t("can_do_title")}
      </h3>
      <ul className="mt-2 space-y-1.5">
        {CAPABILITIES.map(({ key, Icon }) => (
          <li
            key={key}
            dir="auto"
            className="flex items-start gap-2 text-xs text-ui-6"
          >
            <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {t(`can_do_${key}`)}
          </li>
        ))}
      </ul>
    </section>
  );
}
