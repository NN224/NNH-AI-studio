"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { stripLocalePrefix } from "@/lib/i18n/site-locale";
import { MapPin, Settings, Activity } from "lucide-react";
import { cn } from "@/lib/utils";
import { isOwnerEmail } from "@/lib/config/owner";
import { useTranslations } from "next-intl";

// ============================================================================
// Shared Nav Items
// ============================================================================

interface NavItem {
  titleKey: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  {
    titleKey: "locations",
    href: "/dashboard/locations",
    icon: MapPin,
  },
  {
    titleKey: "settings",
    href: "/dashboard/settings",
    icon: Settings,
  },
];

// Single link to Admin Panel (has its own sidebar)
const ownerNavItems: NavItem[] = [
  {
    titleKey: "admin_panel",
    href: "/dashboard/owner",
    icon: Activity,
  },
];


interface MobileSidebarContentProps {
  onNavigate?: () => void;
  userEmail?: string | null;
}

export function MobileSidebarContent({
  onNavigate,
  userEmail,
}: MobileSidebarContentProps): React.JSX.Element {
  const t = useTranslations("sidebar");
  const rawPathname = usePathname();
  const { path: pathname } = stripLocalePrefix(rawPathname || "");
  const isOwner = isOwnerEmail(userEmail);

  return (
    <nav className="flex flex-col gap-1 pt-4">
      {navItems.map((item) => {
        const isActive =
          pathname === item.href ||
          (item.href !== "/dashboard" && pathname.startsWith(item.href));

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:bg-ui-12/5 hover:text-foreground",
            )}
          >
            <item.icon className="h-5 w-5" />
            <span>{t(item.titleKey)}</span>
          </Link>
        );
      })}

      {/* Owner Tools - Only visible to owner */}
      {isOwner && (
        <>
          <div className="my-3 mx-1 border-t border-border" />
          <span className="px-3 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {t("owner_tools")}
          </span>
          {ownerNavItems.map((item) => {
            const isActive = pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-brand-500/20 text-brand-400"
                    : "text-muted-foreground hover:bg-ui-12/5 hover:text-foreground",
                )}
              >
                <item.icon className="h-5 w-5" />
                <span>{t(item.titleKey)}</span>
              </Link>
            );
          })}
        </>
      )}
    </nav>
  );
}
