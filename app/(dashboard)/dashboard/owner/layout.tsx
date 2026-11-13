"use client";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  Activity,
  Bot,
  ChevronLeft,
  ChevronRight,
  Database,
  Globe,
  HardDrive,
  LayoutDashboard,
  Package,
  RefreshCw,
  Search,
  Shield,
  Users,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";

interface SidebarItem {
  titleKey: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface SidebarSection {
  titleKey: string;
  items: SidebarItem[];
}

const sidebarItems: SidebarSection[] = [
  {
    titleKey: "overview",
    items: [
      {
        titleKey: "dashboard",
        href: "/dashboard/owner",
        icon: LayoutDashboard,
      },
      { titleKey: "system_health", href: "/dashboard/owner/health", icon: Zap },
      {
        titleKey: "customers",
        href: "/dashboard/owner/customers",
        icon: Users,
      },
    ],
  },
  {
    titleKey: "diagnostics",
    items: [
      {
        titleKey: "google_tests",
        href: "/dashboard/owner/diagnostics/google",
        icon: Globe,
      },
      {
        titleKey: "ai_tests",
        href: "/dashboard/owner/diagnostics/ai",
        icon: Bot,
      },
      {
        titleKey: "database_tests",
        href: "/dashboard/owner/diagnostics/database",
        icon: Database,
      },
      {
        titleKey: "sync_tests",
        href: "/dashboard/owner/diagnostics/sync",
        icon: RefreshCw,
      },
      {
        titleKey: "security_tests",
        href: "/dashboard/owner/diagnostics/security",
        icon: Shield,
      },
      {
        titleKey: "performance",
        href: "/dashboard/owner/diagnostics/performance",
        icon: Activity,
      },
      {
        titleKey: "enhanced",
        href: "/dashboard/owner/diagnostics/enhanced",
        icon: HardDrive,
      },
    ],
  },
  {
    titleKey: "data",
    items: [
      {
        titleKey: "data_integrity",
        href: "/dashboard/owner/data",
        icon: Database,
      },
      {
        titleKey: "integrations",
        href: "/dashboard/owner/integrations",
        icon: Package,
      },
      {
        titleKey: "semantic_search",
        href: "/dashboard/semantic-search",
        icon: Search,
      },
    ],
  },
];

export default function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const t = useTranslations("owner");
  const tHeader = useTranslations("header");
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      {/* Sidebar: a content column, solid. Below md it is always the icon rail. */}
      <aside
        className={cn(
          "flex flex-col border-e bg-ui-2 transition-all duration-300",
          collapsed ? "w-16" : "w-16 md:w-64",
        )}
      >
        {/* Header */}
        <div className="flex h-14 items-center justify-between border-b px-4">
          {!collapsed && (
            <div className="hidden items-center gap-2 md:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                <Shield className="h-4 w-4 text-foreground" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">{t("admin_panel")}</h2>
                <p className="text-2xs text-muted-foreground">
                  {t("owner_only")}
                </p>
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="hidden h-8 w-8 shrink-0 md:inline-flex"
            aria-label={tHeader(
              collapsed ? "expand_sidebar" : "collapse_sidebar",
            )}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            ) : (
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            )}
          </Button>
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 px-2 py-4">
          <div className="space-y-6">
            {sidebarItems.map((section, i) => (
              <div key={i}>
                {!collapsed && (
                  <h3 className="mb-2 hidden px-3 text-2xs font-semibold uppercase tracking-wider text-muted-foreground md:block">
                    {t(section.titleKey)}
                  </h3>
                )}
                <div className="space-y-1">
                  {section.items.map((item, j) => {
                    const isActive = pathname === item.href;
                    return (
                      <Button
                        key={j}
                        asChild
                        variant={isActive ? "outline" : "ghost"}
                        size="sm"
                        className={cn(
                          "w-full justify-center gap-3 px-2",
                          !collapsed && "md:justify-start md:px-3",
                        )}
                      >
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          aria-label={t(item.titleKey)}
                        >
                          <item.icon className="h-4 w-4 shrink-0" />
                          {!collapsed && (
                            <span className="hidden truncate md:inline">
                              {t(item.titleKey)}
                            </span>
                          )}
                        </Link>
                      </Button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* Footer */}
        {!collapsed && (
          <div className="hidden border-t p-4 md:block">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <div className="h-2 w-2 rounded-full bg-success-bg" />
              <span>{t("system_online")}</span>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-background">
        <div className="h-full p-4 md:p-6">{children}</div>
      </main>
    </div>
  );
}
