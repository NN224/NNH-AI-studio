import { Activity, Database, Globe, Zap } from "lucide-react";

export const quickActions = [
  {
    titleKey: "system_health",
    href: "/dashboard/owner/health",
    icon: Activity,
    color: "text-info",
  },
  {
    titleKey: "data_integrity",
    href: "/dashboard/owner/data",
    icon: Database,
    color: "text-success",
  },
  {
    titleKey: "google_tests",
    href: "/dashboard/owner/diagnostics/google",
    icon: Globe,
    color: "text-purple-500",
  },
  {
    titleKey: "ai_tests",
    href: "/dashboard/owner/diagnostics/ai",
    icon: Zap,
    color: "text-brand-500",
  },
];
