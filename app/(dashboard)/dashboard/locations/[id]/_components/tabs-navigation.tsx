"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
      href: `/dashboard/locations/${locationId}`,
      icon: Building2,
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
      id: "insights",
      labelKey: "tab_insights",
      href: `/dashboard/locations/${locationId}/insights`,
      icon: BarChart3,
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
  "profile",
  "reviews",
  "attributes",
  "media",
  "posts",
  "insights",
  "settings",
] as const;

function getActiveTab(pathname: string, locationId: string): string {
  const basePath = `/dashboard/locations/${locationId}`;

  // Exact match for overview
  if (pathname === basePath) return "overview";

  // Extract the first segment after basePath
  const segment = pathname.replace(basePath, "").split("/")[1];

  // Validate against known tabs
  return VALID_TABS.includes(segment as (typeof VALID_TABS)[number])
    ? segment
    : "overview";
}

interface TabsNavigationProps {
  locationId: string;
}

export function TabsNavigation({ locationId }: TabsNavigationProps) {
  const t = useTranslations("location_layout");
  const pathname = usePathname();
  const tabs = getTabsForLocation(locationId);
  const activeTab = getActiveTab(pathname, locationId);

  return (
    <nav className="flex w-full items-center justify-start gap-1 overflow-x-auto scrollbar-hide snap-x snap-mandatory">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const Icon = tab.icon;

        return (
          <Link
            key={tab.id}
            href={tab.href}
            className={cn(
              "relative z-10 flex items-center gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all whitespace-nowrap shrink-0 snap-start",
              isActive
                ? "text-white"
                : "text-zinc-500 hover:text-white hover:bg-white/5",
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{t(tab.labelKey)}</span>

            {isActive && (
              <motion.div
                layoutId="activeTabIndicator"
                className="absolute inset-0 -z-10 bg-white/[0.08] rounded-lg"
                initial={false}
                transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
