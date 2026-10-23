import { Activity, Database, Globe, Zap } from "lucide-react";

export const quickActions = [
  {
    titleKey: "system_health",
    href: "/dashboard/owner/health",
    icon: Activity,
    color: "text-blue-500",
  },
  {
    titleKey: "data_integrity",
    href: "/dashboard/owner/data",
    icon: Database,
    color: "text-green-500",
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
