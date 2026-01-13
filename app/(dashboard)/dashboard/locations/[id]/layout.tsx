"use client";

import { useParams, usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Building2,
  MessageSquare,
  Image as ImageIcon,
  User,
  Settings,
  Star,
  MapPin,
  Loader2,
  Tags,
  Newspaper,
  BarChart3,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { LocationSyncButton } from "@/components/layout/location-sync-button";
import { AgentInterface } from "@/components/agent/agent-interface";
import { BetaBadge } from "@/components/layout/beta-banner";
import { cn } from "@/lib/utils";
import { getLocationAction } from "@/app/actions/locations";

// Compact Footer for Location Layout
function CompactFooter() {
  const t = useTranslations("location_layout");
  return (
    <div className="shrink-0 px-4 py-2 border-t border-white/5 flex items-center justify-between text-[10px] text-zinc-500">
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard"
          className="hover:text-zinc-300 transition-colors"
        >
          © NNH AI Studio
        </Link>
        <span>•</span>
        <Link href="/privacy" className="hover:text-zinc-300 transition-colors">
          {t("privacy")}
        </Link>
        <Link href="/terms" className="hover:text-zinc-300 transition-colors">
          {t("terms")}
        </Link>
      </div>
      <Link
        href="/status"
        className="flex items-center gap-1.5 hover:text-zinc-300 transition-colors"
      >
        <span className="relative flex h-1.5 w-1.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
        </span>
        {t("all_systems_normal")}
      </Link>
    </div>
  );
}

// ============================================================================
// Types
// ============================================================================

interface LocationBasicInfo {
  id: string;
  locationName: string;
  primaryCategory: string | null;
  averageRating: string | null;
  totalReviewCount: number | null;
  address: {
    locality?: string | null;
    administrativeArea?: string | null;
  } | null;
  metadata: {
    logoUrl?: string | null;
  } | null;
}

// ============================================================================
// Tab Configuration
// ============================================================================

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

function getActiveTab(pathname: string, locationId: string): string {
  // Exact match for overview
  if (pathname === `/dashboard/locations/${locationId}`) {
    return "overview";
  }

  // Check other tabs
  if (pathname.includes("/profile")) return "profile";
  if (pathname.includes("/reviews")) return "reviews";
  if (pathname.includes("/attributes")) return "attributes";
  if (pathname.includes("/media")) return "media";
  if (pathname.includes("/posts")) return "posts";
  if (pathname.includes("/insights")) return "insights";
  if (pathname.includes("/settings")) return "settings";

  return "overview";
}

// ============================================================================
// Location Header Component
// ============================================================================

interface LocationHeaderProps {
  location: LocationBasicInfo | null;
}

function LocationHeader({ location }: LocationHeaderProps) {
  const t = useTranslations("location_layout");
  const router = useRouter();

  if (!location) {
    return (
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.push("/dashboard/locations")}
          className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors group"
        >
          <ArrowLeft className="h-4 w-4 group-hover:text-white transition-colors" />
          <span className="text-sm font-medium">{t("locations")}</span>
        </button>
        <div className="h-6 w-px bg-white/10" />
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-zinc-800 animate-pulse" />
          <div className="h-4 w-32 bg-zinc-800 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  const initials = location.locationName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex items-center gap-4">
      {/* Back Button - Prominent */}
      <button
        onClick={() => router.push("/dashboard/locations")}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-primary/20 border border-white/10 hover:border-primary/30 text-white transition-all group"
      >
        <ArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform" />
        <span className="text-sm font-semibold">{t("back_to_locations")}</span>
      </button>

      <div className="h-6 w-px bg-white/10" />

      {/* Location Info */}
      <div className="flex items-center gap-3">
        {/* Logo */}
        <div className="w-9 h-9 rounded-lg overflow-hidden bg-zinc-800 flex items-center justify-center">
          {location.metadata?.logoUrl ? (
            <Image
              src={location.metadata.logoUrl}
              alt={location.locationName}
              width={36}
              height={36}
              className="object-cover w-full h-full"
            />
          ) : (
            <span className="text-xs font-bold text-white/70">{initials}</span>
          )}
        </div>

        {/* Name & Meta */}
        <div className="hidden sm:block">
          <h1 className="text-sm font-semibold text-white leading-tight">
            {location.locationName}
          </h1>
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            {location.averageRating && (
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                {parseFloat(location.averageRating).toFixed(1)}
              </span>
            )}
            {location.address?.locality && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {location.address.locality}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="ml-auto flex items-center gap-3">
        <BetaBadge />
        <LocationSyncButton
          locationId={location.id}
          locationName={location.locationName}
        />
      </div>
    </div>
  );
}

// ============================================================================
// Tabs Navigation Component
// ============================================================================

function TabsNavigation({
  tabs,
  activeTab,
}: {
  tabs: TabItem[];
  activeTab: string;
}) {
  const t = useTranslations("location_layout");
  return (
    <nav className="flex items-center justify-center gap-1 overflow-x-auto scrollbar-hide">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const Icon = tab.icon;

        return (
          <Link
            key={tab.id}
            href={tab.href}
            className={cn(
              "relative z-10 flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap",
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

// ============================================================================
// Main Layout Component
// ============================================================================

export default function LocationDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const pathname = usePathname();
  const locationId = params.id as string;
  const t = useTranslations("location_layout");

  const [location, setLocation] = useState<LocationBasicInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAgentExpanded, setIsAgentExpanded] = useState(false);

  const tabs = getTabsForLocation(locationId);
  const activeTab = getActiveTab(pathname, locationId);

  // Fetch location basic info
  const fetchLocation = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await getLocationAction({ locationId });
      if (!result.success || !result.data?.location) {
        throw new Error(result.error || "Location not found");
      }
      const loc = result.data.location;
      setLocation({
        id: loc.id,
        locationName: loc.locationName,
        primaryCategory: loc.primaryCategory,
        averageRating: loc.averageRating,
        totalReviewCount: loc.totalReviewCount,
        address: loc.address as LocationBasicInfo["address"],
        metadata: loc.metadata as LocationBasicInfo["metadata"],
      });
    } catch (err) {
      console.error("Failed to load location:", err);
      setError(err instanceof Error ? err.message : "Failed to load location");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLocation();
  }, [locationId]);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-zinc-950">
      {/* Fixed Header with Tabs */}
      <div className="shrink-0 z-30 bg-zinc-950">
        {/* Location Header Row */}
        <div className="px-4 sm:px-6 py-3 border-b border-white/5">
          <LocationHeader location={location} />
        </div>

        {/* Tabs Row */}
        <div className="px-4 sm:px-6 py-2 border-b border-white/5">
          <TabsNavigation tabs={tabs} activeTab={activeTab} />
        </div>
      </div>

      {/* Main Content Area with Agent Sidebar */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Page Content */}
        <div className="flex-1 relative overflow-auto flex flex-col">
          <div className="flex-1">
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="h-6 w-6 animate-spin text-zinc-500" />
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center h-64 p-8">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10">
                  <AlertCircle className="h-8 w-8 text-red-500" />
                </div>
                <h2 className="mb-2 text-xl font-semibold text-white">
                  {t("location_not_found")}
                </h2>
                <p className="mb-6 text-sm text-zinc-400 text-center max-w-md">
                  {t("could_not_load_location")}
                </p>
                <button
                  onClick={fetchLocation}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
                >
                  <RefreshCw className="h-4 w-4" />
                  {t("retry")}
                </button>
              </div>
            ) : (
              children
            )}
          </div>
          {/* Compact Footer inside content area */}
          <CompactFooter />
        </div>

        {/* AI Agent Sidebar - Hidden on mobile, visible on desktop */}
        <aside
          className={cn(
            "hidden lg:flex shrink-0 h-full border-l border-white/5 bg-zinc-950 flex-col overflow-hidden transition-all duration-300",
            isAgentExpanded ? "w-[600px]" : "w-[400px]",
          )}
        >
          <AgentInterface
            locationId={locationId}
            activeTab={activeTab}
            className="h-full w-full"
            isExpanded={isAgentExpanded}
            onToggleExpand={() => setIsAgentExpanded(!isAgentExpanded)}
            autoTriggerBriefing={activeTab === "overview"}
          />
        </aside>
      </div>
    </div>
  );
}
