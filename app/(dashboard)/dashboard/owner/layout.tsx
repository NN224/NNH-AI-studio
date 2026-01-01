"use client";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import {
  Activity,
  BarChart3,
  Bot,
  Bug,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Code2,
  Cpu,
  Database,
  FileText,
  Globe,
  LayoutDashboard,
  Package,
  RefreshCw,
  Settings,
  Shield,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const sidebarItems = [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", href: "/dashboard/owner", icon: LayoutDashboard },
      { title: "Integrations", href: "/dashboard/owner/integrations", icon: Package },
    ],
  },
  {
    title: "Diagnostics",
    items: [
      { title: "Google Tests", href: "/dashboard/owner/diagnostics/google", icon: Globe },
      { title: "AI Tests", href: "/dashboard/owner/diagnostics/ai", icon: Bot },
      { title: "Database Tests", href: "/dashboard/owner/diagnostics/database", icon: Database },
      { title: "Sync Tests", href: "/dashboard/owner/diagnostics/sync", icon: RefreshCw },
    ],
  },
  {
    title: "Code Quality",
    items: [
      { title: "Code Audit", href: "/dashboard/owner/code", icon: Shield },
      { title: "ESLint Report", href: "/dashboard/owner/eslint", icon: Code2 },
    ],
  },
  {
    title: "Data",
    items: [
      { title: "Data Integrity", href: "/dashboard/owner/data", icon: Database },
      { title: "Error Logs", href: "/dashboard/owner/errors", icon: Bug },
    ],
  },
  {
    title: "System",
    items: [
      { title: "Monitoring", href: "/dashboard/owner/monitoring", icon: Activity },
      { title: "Settings", href: "/dashboard/owner/settings", icon: Settings },
    ],
  },
];

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      {/* Sidebar */}
      <aside
        className={cn(
          "border-r bg-zinc-950/50 transition-all duration-300 flex flex-col",
          collapsed ? "w-16" : "w-64"
        )}
      >
        {/* Header */}
        <div className="flex h-14 items-center justify-between border-b px-4">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Shield className="h-4 w-4 text-primary-foreground" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">Admin Panel</h2>
                <p className="text-[10px] text-muted-foreground">Owner Only</p>
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 px-2 py-4">
          <div className="space-y-6">
            {sidebarItems.map((section, i) => (
              <div key={i}>
                {!collapsed && (
                  <h3 className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {section.title}
                  </h3>
                )}
                <div className="space-y-1">
                  {section.items.map((item, j) => {
                    const isActive = pathname === item.href;
                    return (
                      <Link key={j} href={item.href}>
                        <Button
                          variant={isActive ? "secondary" : "ghost"}
                          className={cn(
                            "w-full justify-start gap-3",
                            collapsed && "justify-center px-2"
                          )}
                          size="sm"
                        >
                          <item.icon className={cn("h-4 w-4 shrink-0", isActive && "text-primary")} />
                          {!collapsed && (
                            <span className="truncate">{item.title}</span>
                          )}
                        </Button>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* Footer */}
        {!collapsed && (
          <div className="border-t p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span>System Online</span>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-background">
        <div className="h-full p-6">{children}</div>
      </main>
    </div>
  );
}
