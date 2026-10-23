import type React from "react";
import { BarChart3, Clock, MessageSquare, RefreshCw } from "lucide-react";

interface Highlight {
  icon: React.ElementType;
  titleKey: string;
  descriptionKey: string;
}

/** The four feature highlights under the plans (copy in pricing_page messages). */
export const highlights: Highlight[] = [
  {
    icon: MessageSquare,
    titleKey: "highlight_ai_replies_title",
    descriptionKey: "highlight_ai_replies_desc",
  },
  {
    icon: RefreshCw,
    titleKey: "highlight_auto_sync_title",
    descriptionKey: "highlight_auto_sync_desc",
  },
  {
    icon: BarChart3,
    titleKey: "highlight_analytics_title",
    descriptionKey: "highlight_analytics_desc",
  },
  {
    icon: Clock,
    titleKey: "highlight_monitoring_title",
    descriptionKey: "highlight_monitoring_desc",
  },
];
