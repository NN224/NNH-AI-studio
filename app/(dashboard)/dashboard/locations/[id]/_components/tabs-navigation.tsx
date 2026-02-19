"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useRef, useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Building2,
  MessageSquare,
  Image as ImageIcon,
  User,
  Settings,
  Tags,
  Newspaper,
  BarChart3,
  Bot,
  Trophy,
  TrendingUp,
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
  return [
    {
      id: "overview",
      labelKey: "tab_overview",
      href: `/dashboard/locations/${locationId}/overview`,
      icon: Building2,
    },
    {
      id: "assistant",
      labelKey: "tab_assistant",
      href: `/dashboard/locations/${locationId}/assistant`,
      icon: Bot,
    },
    {
      id: "profile",
      labelKey: "tab_profile",
      href: `/dashboard/locations/${locationId}/profile`,
      icon: User,
    },
    {
      id: "reviews",
      labelKey: "tab_reviews",
      href: `/dashboard/locations/${locationId}/reviews`,
      icon: MessageSquare,
    },
    {
      id: "attributes",
      labelKey: "tab_attributes",
      href: `/dashboard/locations/${locationId}/attributes`,
      icon: Tags,
    },
    {
      id: "media",
      labelKey: "tab_media",
      href: `/dashboard/locations/${locationId}/media`,
      icon: ImageIcon,
    },
    {
      id: "posts",
      labelKey: "tab_posts",
      href: `/dashboard/locations/${locationId}/posts`,
      icon: Newspaper,
    },
    {
      id: "performance",
      labelKey: "tab_performance",
      href: `/dashboard/locations/${locationId}/insights?tab=performance`,
      icon: BarChart3,
    },
    {
      id: "rankings",
      labelKey: "tab_rank_tracking",
      href: `/dashboard/locations/${locationId}/insights?tab=rankings`,
      icon: Trophy,
    },
    {
      id: "competitors",
      labelKey: "tab_competitors",
      href: `/dashboard/locations/${locationId}/insights?tab=competitors`,
      icon: TrendingUp,
    },
    {
      id: "settings",
      labelKey: "tab_settings",
      href: `/dashboard/locations/${locationId}/settings`,
      icon: Settings,
    },
  ];
}

const VALID_TABS = [
  "assistant",
  "profile",
  "reviews",
  "attributes",
  "media",
  "posts",
  "performance",
  "rankings",
  "competitors",
  "settings",
] as const;

function getActiveTab(
  pathname: string,
  locationId: string,
  searchParams: URLSearchParams,
): string {
  const basePath = `/dashboard/locations/${locationId}`;

  // Extract the first segment after basePath
  const segment = pathname.replace(basePath, "").split("/")[1];

  if (segment === "overview" || !segment) return "overview";

  if (segment === "insights") {
    const tabParam = searchParams.get("tab");
    if (
      tabParam === "performance" ||
      tabParam === "rankings" ||
      tabParam === "competitors"
    ) {
      return tabParam;
    }
    return "performance";
  }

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
  const searchParams = useSearchParams();
  const tabs = getTabsForLocation(locationId);
  const activeTab = getActiveTab(
    pathname,
    locationId,
    new URLSearchParams(searchParams.toString()),
  );
  const navRef = useRef<HTMLElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback((): void => {
    const el = navRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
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
      {/* Left fade indicator */}
      {canScrollLeft && (
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-8 z-10 bg-gradient-to-r from-zinc-950 to-transparent" />
      )}
      {/* Right fade indicator */}
      {canScrollRight && (
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 z-10 bg-gradient-to-l from-zinc-950 to-transparent" />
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
                "relative z-10 flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 snap-start uppercase tracking-wider",
                isActive
                  ? "text-brand"
                  : "text-zinc-500 hover:text-zinc-300 hover:bg-white/5",
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 transition-transform duration-150",
                  isActive && "scale-110",
                )}
              />
              <span>{t(tab.labelKey)}</span>

              {isActive && (
                <motion.div
                  layoutId="activeTabIndicator"
                  className="absolute inset-0 -z-10 bg-brand/10 border border-brand/20 rounded-xl shadow-[0_0_15px_rgba(249,115,22,0.1)]"
                  initial={false}
                  transition={{ type: "spring", bounce: 0.15, duration: 0.25 }}
                />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
