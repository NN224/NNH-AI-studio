"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { stripLocalePrefix } from "@/lib/i18n/site-locale";
import {
  MapPin,
  Settings,
  ChevronLeft,
  ChevronRight,
  Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isOwnerEmail } from "@/lib/config/owner";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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

// ============================================================================
// Full Sidebar (Desktop - Expanded)
// ============================================================================

interface AppSidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
  userEmail?: string | null;
}

export function AppSidebar({
  isCollapsed,
  onToggle,
  userEmail,
}: AppSidebarProps): React.JSX.Element {
  const t = useTranslations("sidebar");
  const tCommon = useTranslations("common");
  const rawPathname = usePathname();
  const { path: pathname } = stripLocalePrefix(rawPathname || "");
  const isOwner = isOwnerEmail(userEmail);

  return (
    <>
      {/* Overlay backdrop - يغطي كل الشاشة بما فيها FloatingSidebar */}
      {!isCollapsed && (
        <div
          className="fixed inset-0 bg-black/50 z-[60]"
          onClick={onToggle}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed left-0 top-8 z-[70] h-[calc(100vh-2rem)] border-r border-border bg-background transition-all duration-300 shadow-xl",
          isCollapsed ? "w-16" : "w-64",
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div
            className={cn(
              "flex h-16 items-center border-b border-border px-4",
              isCollapsed ? "justify-center" : "justify-between",
            )}
          >
            {!isCollapsed && (
              <Link
                href="/dashboard/locations"
                className="flex items-center gap-2"
              >
                <Image
                  src="/nnh-logo.png"
                  alt="NNH AI Studio"
                  width={28}
                  height={28}
                  className="w-7 h-7"
                  priority
                />
                <span className="text-lg font-semibold">
                  {tCommon("app_name")}
                </span>
              </Link>
            )}
            {isCollapsed && (
              <Image
                src="/nnh-logo.png"
                alt="NNH AI Studio"
                width={28}
                height={28}
                className="w-7 h-7"
                priority
              />
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 p-2">
            {navItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    isCollapsed
                      ? "justify-center px-2 py-2 w-full"
                      : "gap-3 px-3 py-2",
                  )}
                  title={isCollapsed ? t(item.titleKey) : undefined}
                >
                  <item.icon className="h-5 w-5 shrink-0" />
                  {!isCollapsed && <span>{t(item.titleKey)}</span>}
                </Link>
              );
            })}

            {/* Owner Tools - Only visible to owner */}
            {isOwner && (
              <>
                <div
                  className={cn(
                    "my-3 border-t border-border",
                    isCollapsed ? "mx-2" : "mx-1",
                  )}
                />
                {!isCollapsed && (
                  <span className="px-3 py-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {t("owner_tools")}
                  </span>
                )}
                {ownerNavItems.map((item) => {
                  const isActive = pathname.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center rounded-lg text-sm font-medium transition-colors",
                        isActive
                          ? "bg-orange-500/20 text-orange-400"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground",
                        isCollapsed
                          ? "justify-center px-2 py-2 w-full"
                          : "gap-3 px-3 py-2",
                      )}
                      title={isCollapsed ? t(item.titleKey) : undefined}
                    >
                      <item.icon className="h-5 w-5 shrink-0" />
                      {!isCollapsed && <span>{t(item.titleKey)}</span>}
                    </Link>
                  );
                })}
              </>
            )}
          </nav>

          {/* Collapse Toggle */}
          <div className="border-t border-border p-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onToggle}
              className={cn("w-full", isCollapsed ? "px-2" : "justify-start")}
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <>
                  <ChevronLeft className="h-4 w-4" />
                  <span className="ml-2">{t("collapse")}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}

// ============================================================================
// Floating Sidebar (Always Visible - Circular Icons)
// ============================================================================

interface FloatingSidebarProps {
  onOpenSidebar?: () => void;
  userEmail?: string | null;
}

export function FloatingSidebar({
  onOpenSidebar,
  userEmail,
}: FloatingSidebarProps): React.JSX.Element {
  const t = useTranslations("sidebar");
  const rawPathname = usePathname();
  const { path: pathname } = stripLocalePrefix(rawPathname || "");
  const isOwner = isOwnerEmail(userEmail);

  const isActive = (href: string): boolean => {
    if (href === "/dashboard") {
      return pathname === "/dashboard" || pathname === "/dashboard/";
    }
    return pathname.startsWith(href);
  };

  return (
    <TooltipProvider>
      <div className="fixed left-4 top-1/2 -translate-y-1/2 z-50 hidden lg:flex flex-col gap-3 bg-zinc-950/95 border border-border rounded-full p-2 shadow-[inset_0_1px_0_0_rgba(255,107,0,0.1)] backdrop-blur-xl">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Tooltip key={item.href} delayDuration={0}>
              <TooltipTrigger asChild>
                <Link
                  href={item.href}
                  className={cn(
                    "h-10 w-10 rounded-full grid place-items-center transition-all",
                    active
                      ? "bg-orange-500/20 text-orange-400 shadow-lg shadow-orange-500/25 border border-orange-500/50"
                      : "text-zinc-400 hover:text-orange-400 hover:bg-orange-500/10",
                  )}
                >
                  <Icon className="h-5 w-5" />
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right" className="ml-2">
                {t(item.titleKey)}
              </TooltipContent>
            </Tooltip>
          );
        })}

        {/* Owner Tools - Only visible to owner */}
        {isOwner && (
          <>
            <div className="border-t border-border my-1" />
            {ownerNavItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Tooltip key={item.href} delayDuration={0}>
                  <TooltipTrigger asChild>
                    <Link
                      href={item.href}
                      className={cn(
                        "h-10 w-10 rounded-full grid place-items-center transition-all",
                        active
                          ? "bg-orange-500/20 text-orange-400 shadow-lg shadow-orange-500/25 border border-orange-500/50"
                          : "text-zinc-400 hover:text-orange-400 hover:bg-orange-500/10",
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="ml-2">
                    {t(item.titleKey)}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </>
        )}

        {/* زر السهم لفتح Sidebar الكبير */}
        {onOpenSidebar && (
          <div className="border-t border-border pt-2 mt-1">
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <Button
                  onClick={onOpenSidebar}
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "h-10 w-10 rounded-full grid place-items-center transition-all",
                    "text-zinc-400 hover:text-orange-400 hover:bg-orange-500/10",
                  )}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" className="ml-2">
                {t("open_sidebar")}
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}

// ============================================================================
// Mobile Sidebar Content
// ============================================================================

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
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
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
                    ? "bg-orange-500/20 text-orange-400"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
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
