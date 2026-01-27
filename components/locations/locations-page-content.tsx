"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import {
  Star,
  AlertTriangle,
  Search,
  LayoutGrid,
  List,
  Map,
  ChevronRight,
  Building2,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { LocationData } from "./location-card";

// ============================================================================
// Types
// ============================================================================

type ViewMode = "grid" | "list" | "map";
type HealthStatus = "good" | "fair" | "critical";

interface LocationWithHealth extends LocationData {
  healthScore: number;
  healthStatus: HealthStatus;
  issues: string[];
}

// ============================================================================
// Health Score Calculator
// ============================================================================

function calculateHealthScore(location: LocationData): {
  score: number;
  status: HealthStatus;
  issues: string[];
} {
  let score = 100;
  const issues: string[] = [];

  // Rating (25 points)
  if (location.averageRating) {
    const rating = parseFloat(location.averageRating);
    if (rating < 3.0) {
      score -= 25;
      issues.push("Low rating (below 3.0)");
    } else if (rating < 4.0) {
      score -= 15;
      issues.push("Rating needs improvement");
    } else if (rating < 4.5) {
      score -= 5;
    }
  } else {
    score -= 10;
    issues.push("No reviews yet");
  }

  // Profile completeness (25 points)
  if (!location.phone) {
    score -= 8;
    issues.push("Missing phone number");
  }
  if (!location.websiteUrl) {
    score -= 8;
    issues.push("Missing website");
  }
  if (!location.description) {
    score -= 9;
    issues.push("Missing description");
  }

  // Hours (25 points)
  if (!location.regularHours?.periods?.length) {
    score -= 25;
    issues.push("Business hours not set");
  }

  // Recent activity - pending reviews (25 points)
  const pendingCount = location.pendingReviewsCount ?? 0;
  if (pendingCount > 10) {
    score -= 25;
    issues.push(`${pendingCount} reviews pending response`);
  } else if (pendingCount > 5) {
    score -= 15;
    issues.push(`${pendingCount} reviews pending response`);
  } else if (pendingCount > 0) {
    score -= 5;
  }

  // Determine status
  let status: HealthStatus = "good";
  if (score < 50) {
    status = "critical";
  } else if (score < 80) {
    status = "fair";
  }

  return { score: Math.max(0, score), status, issues };
}

// ============================================================================
// Health Badge Component
// ============================================================================

function HealthBadge({
  status,
  score,
}: {
  status: HealthStatus;
  score: number;
}) {
  const t = useTranslations("locations");
  const config = {
    good: {
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/30",
      text: "text-emerald-400",
      icon: CheckCircle2,
      label: t("good"),
    },
    fair: {
      bg: "bg-amber-500/10",
      border: "border-amber-500/30",
      text: "text-amber-400",
      icon: AlertCircle,
      label: t("fair"),
    },
    critical: {
      bg: "bg-red-500/10",
      border: "border-red-500/30",
      text: "text-red-400",
      icon: XCircle,
      label: t("critical"),
    },
  };

  const { bg, border, text, icon: Icon, label } = config[status];

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium border",
        bg,
        border,
        text,
      )}
    >
      <Icon className="h-3 w-3" />
      <span>{label}</span>
      <span className="opacity-60">({score})</span>
    </div>
  );
}

// ============================================================================
// Location Card - Grid View
// ============================================================================

function LocationGridCard({
  location,
  priority = false,
}: {
  location: LocationWithHealth;
  priority?: boolean;
}) {
  const t = useTranslations("locations");
  const logoUrl = location.metadata?.logoUrl;
  const coverUrl = location.metadata?.coverUrl;

  return (
    <Link href={`/dashboard/locations/${location.id}/overview`}>
      <motion.div
        whileHover={{ y: -2 }}
        className="group relative overflow-hidden rounded-xl border border-white/10 bg-zinc-900/50 transition-all hover:border-primary/30 hover:bg-zinc-900/80"
      >
        {/* Cover Image */}
        <div className="relative h-32 bg-gradient-to-br from-zinc-800 to-zinc-900">
          {coverUrl ? (
            <Image
              src={coverUrl}
              alt={location.locationName}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              priority={priority}
              className="object-cover opacity-80 group-hover:opacity-100 transition-opacity"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <Building2 className="h-12 w-12 text-zinc-700" />
            </div>
          )}
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-transparent" />

          {/* Logo */}
          {logoUrl && (
            <div className="absolute -bottom-5 left-4">
              <div className="h-14 w-14 rounded-xl border-2 border-zinc-900 bg-zinc-800 overflow-hidden shadow-lg">
                <Image
                  src={logoUrl}
                  alt=""
                  width={56}
                  height={56}
                  className="object-cover"
                />
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div className={cn("p-4", logoUrl && "pt-8")}>
          {/* Name & Category */}
          <div className="mb-3">
            <h3 className="font-semibold text-white truncate group-hover:text-primary transition-colors">
              {location.locationName}
            </h3>
            {location.primaryCategory && (
              <p className="text-xs text-zinc-500 truncate">
                {location.primaryCategory}
              </p>
            )}
          </div>

          {/* Rating & Reviews */}
          <div className="flex items-center gap-3 mb-3">
            {location.averageRating ? (
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                <span className="text-sm font-medium text-white">
                  {parseFloat(location.averageRating).toFixed(1)}
                </span>
              </div>
            ) : (
              <span className="text-xs text-zinc-500">{t("no_rating")}</span>
            )}
            <span className="text-zinc-600">•</span>
            <span className="text-sm text-zinc-400">
              {t("n_reviews", { count: location.totalReviewCount ?? 0 })}
            </span>
          </div>

          {/* Health Status */}
          <HealthBadge
            status={location.healthStatus}
            score={location.healthScore}
          />
        </div>

        {/* Hover Arrow */}
        <div className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
          <ChevronRight className="h-5 w-5 text-primary" />
        </div>
      </motion.div>
    </Link>
  );
}

// ============================================================================
// Location Row - List View
// ============================================================================

function LocationListRow({ location }: { location: LocationWithHealth }) {
  const t = useTranslations("locations");
  const logoUrl = location.metadata?.logoUrl;

  return (
    <Link href={`/dashboard/locations/${location.id}/overview`}>
      <motion.div
        whileHover={{ x: 2 }}
        className="group flex items-center gap-4 p-4 rounded-xl border border-white/10 bg-zinc-900/50 transition-all hover:border-primary/30 hover:bg-zinc-900/80"
      >
        {/* Logo */}
        <div className="shrink-0 h-12 w-12 rounded-lg bg-zinc-800 overflow-hidden border border-white/10">
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt=""
              width={48}
              height={48}
              className="object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center">
              <Building2 className="h-5 w-5 text-zinc-600" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-white truncate group-hover:text-primary transition-colors">
            {location.locationName}
          </h3>
          <p className="text-xs text-zinc-500 truncate">
            {location.primaryCategory || t("uncategorized")}
          </p>
        </div>

        {/* Rating */}
        <div className="shrink-0 text-center">
          {location.averageRating ? (
            <div className="flex items-center gap-1">
              <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
              <span className="text-sm font-medium text-white">
                {parseFloat(location.averageRating).toFixed(1)}
              </span>
            </div>
          ) : (
            <span className="text-xs text-zinc-500">—</span>
          )}
        </div>

        {/* Reviews */}
        <div className="shrink-0 w-20 text-center">
          <span className="text-sm text-zinc-400">
            {location.totalReviewCount ?? 0}
          </span>
          <p className="text-[10px] text-zinc-600">{t("reviews")}</p>
        </div>

        {/* Health */}
        <div className="shrink-0">
          <HealthBadge
            status={location.healthStatus}
            score={location.healthScore}
          />
        </div>

        {/* Arrow */}
        <ChevronRight className="shrink-0 h-4 w-4 text-zinc-600 group-hover:text-primary transition-colors" />
      </motion.div>
    </Link>
  );
}

// ============================================================================
// Needs Attention Card
// ============================================================================

function AttentionCard({ location }: { location: LocationWithHealth }) {
  const t = useTranslations("locations");
  const logoUrl = location.metadata?.logoUrl;
  const mainIssue = location.issues[0];

  return (
    <Link href={`/dashboard/locations/${location.id}/overview`}>
      <motion.div
        whileHover={{ scale: 1.02 }}
        className={cn(
          "relative overflow-hidden rounded-xl border p-4 transition-all",
          location.healthStatus === "critical"
            ? "border-red-500/30 bg-red-500/5 hover:border-red-500/50"
            : "border-amber-500/30 bg-amber-500/5 hover:border-amber-500/50",
        )}
      >
        <div className="flex items-start gap-3">
          {/* Logo */}
          <div className="shrink-0 h-10 w-10 rounded-lg bg-zinc-800 overflow-hidden border border-white/10">
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt=""
                width={40}
                height={40}
                className="object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center">
                <Building2 className="h-4 w-4 text-zinc-600" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="font-medium text-white truncate">
                {location.locationName}
              </h4>
              {location.averageRating && (
                <div className="flex items-center gap-0.5">
                  <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                  <span className="text-xs text-zinc-400">
                    {parseFloat(location.averageRating).toFixed(1)}
                  </span>
                </div>
              )}
            </div>
            <p
              className={cn(
                "text-xs mt-1",
                location.healthStatus === "critical"
                  ? "text-red-400"
                  : "text-amber-400",
              )}
            >
              {mainIssue}
            </p>
          </div>

          {/* Action */}
          <Button
            size="sm"
            variant="ghost"
            className={cn(
              "shrink-0 text-xs",
              location.healthStatus === "critical"
                ? "text-red-400 hover:text-red-300 hover:bg-red-500/10"
                : "text-amber-400 hover:text-amber-300 hover:bg-amber-500/10",
            )}
          >
            {t("fix_now")}
            <ChevronRight className="h-3 w-3 ml-1" />
          </Button>
        </div>
      </motion.div>
    </Link>
  );
}

// ============================================================================
// View Toggle
// ============================================================================

function ViewToggle({
  view,
  onChange,
}: {
  view: ViewMode;
  onChange: (view: ViewMode) => void;
}) {
  const t = useTranslations("locations");
  const views: { id: ViewMode; icon: typeof LayoutGrid; label: string }[] = [
    { id: "grid", icon: LayoutGrid, label: t("grid") },
    { id: "list", icon: List, label: t("list") },
    { id: "map", icon: Map, label: t("map") },
  ];

  return (
    <div className="flex items-center rounded-lg border border-white/10 bg-zinc-900/50 p-1">
      {views.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          onClick={() => onChange(id)}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all",
            view === id
              ? "bg-primary text-black"
              : "text-zinc-400 hover:text-white hover:bg-white/5",
          )}
        >
          <Icon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}

// ============================================================================
// Main Component
// ============================================================================

interface LocationsPageContentProps {
  locations: LocationData[];
  hasGoogleAccount: boolean;
}

export function LocationsPageContent({ locations }: LocationsPageContentProps) {
  const t = useTranslations("locations");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  // Calculate health for all locations
  const locationsWithHealth = useMemo(() => {
    return locations.map((loc) => {
      const { score, status, issues } = calculateHealthScore(loc);
      return {
        ...loc,
        healthScore: score,
        healthStatus: status,
        issues,
      } as LocationWithHealth;
    });
  }, [locations]);

  // Filter locations
  const filteredLocations = useMemo(() => {
    if (!searchQuery.trim()) return locationsWithHealth;
    const query = searchQuery.toLowerCase();
    return locationsWithHealth.filter(
      (loc) =>
        loc.locationName.toLowerCase().includes(query) ||
        loc.primaryCategory?.toLowerCase().includes(query),
    );
  }, [locationsWithHealth, searchQuery]);

  // Get locations needing attention
  const needsAttention = useMemo(() => {
    return locationsWithHealth
      .filter((loc) => loc.healthStatus !== "good")
      .sort((a, b) => a.healthScore - b.healthScore)
      .slice(0, 3);
  }, [locationsWithHealth]);

  // Calculate stats
  const stats = useMemo(() => {
    const total = locations.length;
    const withRating = locations.filter((l) => l.averageRating);
    const avgRating =
      withRating.length > 0
        ? withRating.reduce(
            (sum, loc) => sum + parseFloat(loc.averageRating!),
            0,
          ) / withRating.length
        : 0;
    const totalReviews = locations.reduce(
      (sum, loc) => sum + (loc.totalReviewCount ?? 0),
      0,
    );
    const attentionCount = locationsWithHealth.filter(
      (loc) => loc.healthStatus !== "good",
    ).length;

    return { total, avgRating, totalReviews, attentionCount };
  }, [locations, locationsWithHealth]);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{t("locations")}</h1>
          <p className="text-sm text-zinc-500">
            {stats.total !== 1
              ? t("manage_n_locations_plural", { count: stats.total })
              : t("manage_n_locations", { count: stats.total })}
          </p>
        </div>
      </div>

      {/* Needs Attention Section */}
      {needsAttention.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-medium text-white">
                {t("needs_attention")} ({needsAttention.length})
              </h2>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {needsAttention.map((location) => (
              <AttentionCard key={location.id} location={location} />
            ))}
          </div>
        </motion.section>
      )}

      {/* All Locations Section */}
      <section>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-4">
          <h2 className="text-sm font-medium text-zinc-400">
            {t("all_locations")} ({filteredLocations.length})
          </h2>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <Input
                type="search"
                placeholder={t("search_locations")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-zinc-900/50 border-white/10 text-white placeholder:text-zinc-500"
              />
            </div>

            {/* View Toggle */}
            <ViewToggle view={viewMode} onChange={setViewMode} />
          </div>
        </div>

        {/* Locations Grid/List */}
        <AnimatePresence mode="wait">
          {filteredLocations.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-16 text-center"
            >
              <Search className="h-10 w-10 text-zinc-600 mb-4" />
              <h3 className="text-lg font-medium text-white">
                {t("no_results")}
              </h3>
              <p className="text-sm text-zinc-500 mt-1">
                {t("no_locations_match", { query: searchQuery })}
              </p>
              <Button
                variant="ghost"
                onClick={() => setSearchQuery("")}
                className="mt-4 text-primary"
              >
                {t("clear_search")}
              </Button>
            </motion.div>
          ) : viewMode === "grid" ? (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {filteredLocations.map((location, index) => (
                <LocationGridCard
                  key={location.id}
                  location={location}
                  priority={index < 4}
                />
              ))}
            </motion.div>
          ) : viewMode === "list" ? (
            <motion.div
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-2"
            >
              {filteredLocations.map((location) => (
                <LocationListRow key={location.id} location={location} />
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="map"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="h-[500px] rounded-xl border border-white/10 bg-zinc-900/50 flex items-center justify-center"
            >
              <div className="text-center">
                <Map className="h-12 w-12 text-zinc-600 mx-auto mb-3" />
                <p className="text-zinc-500">{t("map_coming_soon")}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
