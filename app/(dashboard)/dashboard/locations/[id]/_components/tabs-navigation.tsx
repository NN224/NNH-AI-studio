"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  MessageSquare,
  User,
  Settings,
  BarChart3,
  Bot,
  Megaphone,
  ListChecks,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface TabItem {
  id: string;
  labelKey: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

function getTabsForLocation(locationId: string): TabItem[] {
  const base = `/dashboard/locations/${locationId}`;
  return [
    {
      id: "overview",
      labelKey: "tab_overview",
      href: `${base}/overview`,
      icon: Building2,
    },
    {
      id: "reviews",
      labelKey: "tab_reviews",
      href: `${base}/reviews`,
      icon: MessageSquare,
    },
    {
      id: "posts",
      labelKey: "tab_posts",
      href: `${base}/posts`,
      icon: Megaphone,
    },
    {
      id: "profile",
      labelKey: "tab_profile",
      href: `${base}/profile`,
      icon: User,
    },
    {
      id: "listings",
      labelKey: "tab_listings",
      href: `${base}/listings`,
      icon: ListChecks,
    },
    {
      id: "performance",
      labelKey: "tab_performance",
      href: `${base}/insights?tab=performance`,
      icon: BarChart3,
    },
    {
      id: "assistant",
      labelKey: "tab_assistant",
      href: `${base}/assistant`,
      icon: Bot,
    },
  ];
}

const VALID_TABS = [
  "assistant",
  "profile",
  "listings",
  "reviews",
  "posts",
  "performance",
  "settings",
] as const;

function getActiveTab(pathname: string, locationId: string): string {
  const basePath = `/dashboard/locations/${locationId}`;

  // Extract the first segment after basePath
  const segment = pathname.replace(basePath, "").split("/")[1];

  if (segment === "overview" || !segment) return "overview";

  if (segment === "insights") return "performance";

  // Validate against known tabs
  return VALID_TABS.includes(segment as (typeof VALID_TABS)[number])
    ? segment
    : "overview";
}

interface TabsNavigationProps {
  locationId: string;
}

export function TabsNavigation({
  locationId,
}: TabsNavigationProps): React.JSX.Element {
  const t = useTranslations("location_layout");
  const pathname = usePathname();
  const tabs = getTabsForLocation(locationId);
  const activeTab = getActiveTab(pathname, locationId);
  const navRef = useRef<HTMLElement>(null);
  const [canScrollStart, setCanScrollStart] = useState(false);
  const [canScrollEnd, setCanScrollEnd] = useState(false);

  const updateScrollState = useCallback((): void => {
    const el = navRef.current;
    if (!el) return;
    // scrollLeft is negative in RTL; the distance from the start edge is what matters.
    const scrolled = Math.abs(el.scrollLeft);
    setCanScrollStart(scrolled > 4);
    setCanScrollEnd(scrolled + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect((): (() => void) | void => {
    const el = navRef.current;
    if (el === null || el === undefined) return;
    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    const ro = new ResizeObserver(updateScrollState);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateScrollState);
      ro.disconnect();
    };
  }, [updateScrollState]);

  return (
    <div className="relative">
      {/* Fade at the start edge when tabs are hidden there */}
      {canScrollStart && (
        <div className="pointer-events-none absolute start-0 top-0 bottom-0 w-8 z-10 bg-gradient-to-r from-ui-1 to-transparent rtl:bg-gradient-to-l" />
      )}
      {/* Fade at the end edge */}
      {canScrollEnd && (
        <div className="pointer-events-none absolute end-0 top-0 bottom-0 w-8 z-10 bg-gradient-to-l from-ui-1 to-transparent rtl:bg-gradient-to-r" />
      )}
      <nav
        ref={navRef}
        className="flex w-full items-center justify-start gap-2 overflow-x-auto scrollbar-hide snap-x snap-mandatory py-1"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          const Icon = tab.icon;

          return (
            <Link
              key={tab.id}
              href={tab.href}
              prefetch={true}
              className={cn(
                "relative z-10 flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 snap-start normal-case",
                isActive
                  ? "text-brand"
                  : "text-ui-6 hover:text-ui-8 hover:bg-ui-12/5",
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 transition-transform duration-150",
                  isActive && "scale-110",
                )}
              />
              <span>{t(tab.labelKey)}</span>

              {/* Selected state: the kit's 2px underline, no fill or shadow */}
              {isActive && (
                <motion.div
                  layoutId="activeTabIndicator"
                  className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-brand"
                  initial={false}
                  transition={{ type: "spring", bounce: 0.15, duration: 0.25 }}
                />
              )}
            </Link>
          );
        })}

        {/* Settings is a gear at the end of the bar, not a full tab */}
        <Link
          href={`/dashboard/locations/${locationId}/settings`}
          prefetch={true}
          aria-label={t("tab_settings")}
          title={t("tab_settings")}
          aria-current={activeTab === "settings" ? "page" : undefined}
          className={cn(
            "relative z-10 ms-auto flex shrink-0 snap-start items-center rounded-md p-2 transition-colors duration-150",
            activeTab === "settings"
              ? "text-brand"
              : "text-ui-6 hover:text-ui-8 hover:bg-ui-12/5",
          )}
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
        </Link>
      </nav>
    </div>
  );
}
