import { Activity, Database, Globe, Zap } from "lucide-react";

export const quickActions = [
  {
    titleKey: "system_health",
    href: "/dashboard/owner/health",
    icon: Activity,
  },
  {
    titleKey: "data_integrity",
    href: "/dashboard/owner/data",
    icon: Database,
  },
  {
    titleKey: "google_tests",
    href: "/dashboard/owner/diagnostics/google",
    icon: Globe,
  },
  {
    titleKey: "ai_tests",
    href: "/dashboard/owner/diagnostics/ai",
    icon: Zap,
  },
];
