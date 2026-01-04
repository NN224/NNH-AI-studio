"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import {
  Star,
  MessageSquare,
  TrendingUp,
  AlertTriangle,
  Clock,
  Phone,
  Globe,
  MapPin,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { calculateProfileStrength, getTopRecommendation } from "@/lib/seo/profile-score";

// ============================================================================
// Types
// ============================================================================

interface LocationData {
  id: string;
  locationName: string;
  primaryCategory: string | null;
  address: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
  } | null;
  phone: string | null;
  websiteUrl: string | null;
  regularHours: {
    periods?: Array<{
      openDay?: string | null;
      openTime?: { hours?: number; minutes?: number } | null;
      closeDay?: string | null;
      closeTime?: { hours?: number; minutes?: number } | null;
    }> | null;
  } | null;
  description: string | null;
  averageRating: string | null;
  totalReviewCount: number | null;
  metadata: {
    logoUrl?: string | null;
    coverUrl?: string | null;
    mapsUri?: string | null;
  } | null;
  pendingReviewsCount?: number;
}

// ============================================================================
// Helper Functions
// ============================================================================

function getOpenStatus(regularHours: LocationData["regularHours"]): { isOpen: boolean; text: string } | null {
  if (!regularHours?.periods?.length) return null;

  const now = new Date();
  const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const today = days[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todayPeriods = regularHours.periods.filter((p) => p.openDay === today);
  if (todayPeriods.length === 0) return { isOpen: false, text: "Closed today" };

  for (const period of todayPeriods) {
    const openHours = period.openTime?.hours ?? 0;
    const openMinutes = period.openTime?.minutes ?? 0;
    const closeHours = period.closeTime?.hours ?? 24;
    const closeMinutes = period.closeTime?.minutes ?? 0;

    const openTime = openHours * 60 + openMinutes;
    const closeTime = closeHours * 60 + closeMinutes;

    if (openHours === 0 && closeHours === 24) {
      return { isOpen: true, text: "Open 24h" };
    }

    if (currentMinutes >= openTime && currentMinutes < closeTime) {
      const closeFormatted = `${closeHours > 12 ? closeHours - 12 : closeHours}:${closeMinutes.toString().padStart(2, "0")} ${closeHours >= 12 ? "PM" : "AM"}`;
      return { isOpen: true, text: `Closes ${closeFormatted}` };
    }
  }

  return { isOpen: false, text: "Closed" };
}

// ============================================================================
// Loading Skeleton
// ============================================================================

function OverviewSkeleton() {
  return (
    <div className="p-6 space-y-6">
      {/* Stats Grid Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl bg-zinc-900" />
        ))}
      </div>
      {/* Cards Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-64 rounded-xl bg-zinc-900" />
        <Skeleton className="h-64 rounded-xl bg-zinc-900" />
      </div>
    </div>
  );
}

// ============================================================================
// Stat Card Component
// ============================================================================

function StatCard({
  icon: Icon,
  label,
  value,
  subValue,
  iconColor,
  iconBg,
  trend,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  subValue?: string;
  iconColor: string;
  iconBg: string;
  trend?: { value: number; isPositive: boolean };
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-white/10 bg-zinc-900/50 p-4"
    >
      <div className="flex items-start justify-between">
        <div className={cn("p-2 rounded-lg", iconBg)}>
          <Icon className={cn("h-5 w-5", iconColor)} />
        </div>
        {trend && (
          <span
            className={cn(
              "text-xs font-medium px-1.5 py-0.5 rounded",
              trend.isPositive
                ? "text-emerald-400 bg-emerald-500/10"
                : "text-red-400 bg-red-500/10"
            )}
          >
            {trend.isPositive ? "+" : ""}
            {trend.value}%
          </span>
        )}
      </div>
      <div className="mt-3">
        <p className="text-2xl font-bold text-white">{value}</p>
        {subValue && <p className="text-xs text-zinc-500 mt-0.5">{subValue}</p>}
        <p className="text-xs text-zinc-400 mt-1">{label}</p>
      </div>
    </motion.div>
  );
}

// ============================================================================
// Quick Action Card
// ============================================================================

function QuickActionCard({
  icon: Icon,
  title,
  description,
  href,
  badge,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  href: string;
  badge?: { text: string; color: string };
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 p-4 rounded-xl border border-white/10 bg-zinc-900/30 hover:bg-zinc-900/50 hover:border-primary/30 transition-all group"
    >
      <div className="p-2.5 rounded-lg bg-white/5 text-zinc-400 group-hover:text-primary group-hover:bg-primary/10 transition-colors">
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-white">{title}</p>
          {badge && (
            <span className={cn("text-xs px-1.5 py-0.5 rounded", badge.color)}>
              {badge.text}
            </span>
          )}
        </div>
        <p className="text-xs text-zinc-500 truncate">{description}</p>
      </div>
      <ArrowRight className="h-4 w-4 text-zinc-600 group-hover:text-primary transition-colors" />
    </Link>
  );
}

// ============================================================================
// Main Component
// ============================================================================

function isValidUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function LocationOverviewPage() {
  const params = useParams();
  const router = useRouter();
  const locationId = params.id as string;

  const [location, setLocation] = useState<LocationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch location data
  useEffect(() => {
    async function fetchLocation() {
      try {
        const response = await fetch(`/api/locations/${locationId}`);
        if (!response.ok) throw new Error("Location not found");
        const data = await response.json();
        setLocation(data);
      } catch {
        router.push("/dashboard/locations");
      } finally {
        setIsLoading(false);
      }
    }
    fetchLocation();
  }, [locationId, router]);

  if (isLoading) return <OverviewSkeleton />;
  if (!location) return null;

  const rating = location.averageRating ? parseFloat(location.averageRating) : 0;
  const profileStrength = calculateProfileStrength(location);
  const topRecommendation = getTopRecommendation(profileStrength.missingFields);
  const openStatus = getOpenStatus(location.regularHours);
  const pendingReviews = location.pendingReviewsCount ?? 0;

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      {/* ═══════════════════════════════════════════════════════
          STATS ROW
      ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Star}
          label="Average Rating"
          value={rating > 0 ? rating.toFixed(1) : "—"}
          subValue={`${location.totalReviewCount ?? 0} total reviews`}
          iconColor="text-amber-400"
          iconBg="bg-amber-500/10"
        />
        <StatCard
          icon={MessageSquare}
          label="Pending Reviews"
          value={pendingReviews}
          subValue="Need response"
          iconColor={pendingReviews > 0 ? "text-orange-400" : "text-emerald-400"}
          iconBg={pendingReviews > 0 ? "bg-orange-500/10" : "bg-emerald-500/10"}
        />
        <StatCard
          icon={TrendingUp}
          label="Profile Score"
          value={`${profileStrength.score}%`}
          subValue={profileStrength.status.label}
          iconColor={
            profileStrength.score >= 80
              ? "text-emerald-400"
              : profileStrength.score >= 60
              ? "text-yellow-400"
              : "text-red-400"
          }
          iconBg={
            profileStrength.score >= 80
              ? "bg-emerald-500/10"
              : profileStrength.score >= 60
              ? "bg-yellow-500/10"
              : "bg-red-500/10"
          }
        />
        <StatCard
          icon={openStatus?.isOpen ? CheckCircle2 : Clock}
          label="Status"
          value={openStatus?.isOpen ? "Open" : "Closed"}
          subValue={openStatus?.text || "Hours not set"}
          iconColor={openStatus?.isOpen ? "text-emerald-400" : "text-zinc-400"}
          iconBg={openStatus?.isOpen ? "bg-emerald-500/10" : "bg-zinc-500/10"}
        />
      </div>

      {/* ═══════════════════════════════════════════════════════
          AI RECOMMENDATION (if any)
      ═══════════════════════════════════════════════════════ */}
      {topRecommendation && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-primary/20 bg-primary/5 p-4"
        >
          <div className="flex items-start gap-4">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-white">AI Recommendation</p>
              <p className="text-sm text-zinc-400 mt-1">
                {topRecommendation.message}{" "}
                <span className="text-primary">{topRecommendation.impact}</span>
              </p>
            </div>
            <Button
              size="sm"
              onClick={() => router.push(`/dashboard/locations/${locationId}/profile`)}
              className="bg-primary text-black hover:bg-primary/90"
            >
              Fix Now
            </Button>
          </div>
        </motion.div>
      )}

      {/* ═══════════════════════════════════════════════════════
          MAIN CONTENT GRID
      ═══════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-xl border border-white/10 bg-zinc-900/50 overflow-hidden"
        >
          {/* Cover Image */}
          <div className="relative h-32 bg-gradient-to-br from-zinc-800 to-zinc-900">
            {location.metadata?.coverUrl ? (
              <Image
                src={location.metadata.coverUrl}
                alt={location.locationName}
                fill
                sizes="100vw"
                priority
                className="object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/5" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-transparent to-transparent" />

            {/* Logo */}
            <div className="absolute -bottom-6 left-4">
              <div className="w-14 h-14 rounded-xl border-2 border-zinc-800 bg-zinc-900 overflow-hidden shadow-xl">
                {location.metadata?.logoUrl ? (
                  <Image
                    src={location.metadata.logoUrl}
                    alt={location.locationName}
                    width={56}
                    height={56}
                    className="object-cover w-full h-full"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/30 to-primary/10 text-xl font-bold text-primary">
                    {location.locationName.charAt(0)}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-4 pt-10">
            <h3 className="text-lg font-semibold text-white mb-1">
              {location.locationName}
            </h3>
            {location.primaryCategory && (
              <p className="text-sm text-zinc-500 mb-4">{location.primaryCategory}</p>
            )}

            <div className="space-y-3">
              {location.address && (
                <div className="flex items-start gap-3 text-sm">
                  <MapPin className="h-4 w-4 text-zinc-500 mt-0.5 shrink-0" />
                  <span className="text-zinc-400">
                    {[
                      location.address.addressLines?.[0],
                      location.address.locality,
                      location.address.administrativeArea,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </div>
              )}
              {location.phone && (
                <div className="flex items-center gap-3 text-sm">
                  <Phone className="h-4 w-4 text-zinc-500 shrink-0" />
                  <span className="text-zinc-400">{location.phone}</span>
                </div>
              )}
              {location.websiteUrl && (
                <div className="flex items-center gap-3 text-sm">
                  <Globe className="h-4 w-4 text-zinc-500 shrink-0" />
                  <a
                    href={isValidUrl(location.websiteUrl) ? location.websiteUrl : '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline truncate"
                    onClick={(e) => {
                      if (!isValidUrl(location.websiteUrl)) {
                        e.preventDefault();
                        console.warn('Blocked potentially unsafe URL:', location.websiteUrl);
                      }
                    }}
                  >
                    {location.websiteUrl ? location.websiteUrl.replace(/^https?:\/\//, "").split("/")[0] : 'Invalid URL'}
                  </a>
                </div>
              )}
            </div>

            {/* View on Google Maps */}
            {location.metadata?.mapsUri && (
              <a
                href={isValidUrl(location.metadata?.mapsUri) ? location.metadata.mapsUri! : '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex items-center justify-center gap-2 w-full py-2.5 text-sm font-medium text-zinc-400 hover:text-white border border-white/10 rounded-lg hover:bg-white/5 transition-colors"
                onClick={(e) => {
                  if (!isValidUrl(location.metadata?.mapsUri)) {
                    e.preventDefault();
                    console.warn('Blocked potentially unsafe URL:', location.metadata?.mapsUri);
                  }
                }}
              >
                <ExternalLink className="h-4 w-4" />
                View on Google Maps
              </a>
            )}
          </div>
        </motion.div>

        {/* Quick Actions Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-xl border border-white/10 bg-zinc-900/50 p-4"
        >
          <h3 className="text-sm font-semibold text-white mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <QuickActionCard
              icon={MessageSquare}
              title="Manage Reviews"
              description={`${pendingReviews} reviews need attention`}
              href={`/dashboard/locations/${locationId}/reviews`}
              badge={
                pendingReviews > 0
                  ? { text: String(pendingReviews), color: "text-orange-400 bg-orange-500/10" }
                  : undefined
              }
            />
            <QuickActionCard
              icon={TrendingUp}
              title="SEO Rankings"
              description="Track your local search performance"
              href={`/dashboard/locations/${locationId}/rank-tracker`}
            />
            <QuickActionCard
              icon={AlertTriangle}
              title="Profile Health"
              description={`${profileStrength.missingFields.length} items need attention`}
              href={`/dashboard/locations/${locationId}/business-info`}
              badge={
                profileStrength.missingFields.length > 0
                  ? {
                      text: String(profileStrength.missingFields.length),
                      color: "text-amber-400 bg-amber-500/10",
                    }
                  : undefined
              }
            />
          </div>
        </motion.div>
      </div>

      {/* ═══════════════════════════════════════════════════════
          PROFILE COMPLETION
      ═══════════════════════════════════════════════════════ */}
      {profileStrength.missingFields.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="rounded-xl border border-white/10 bg-zinc-900/50 p-4"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Complete Your Profile</h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                {profileStrength.missingFields.length} items remaining
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-24 h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full"
                  style={{ width: `${profileStrength.score}%` }}
                />
              </div>
              <span className="text-sm font-medium text-white">
                {profileStrength.score}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {profileStrength.breakdown
              .filter((item) => !item.completed)
              .slice(0, 6)
              .map((item) => (
                <div
                  key={item.field}
                  className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/5"
                >
                  <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{item.field}</p>
                    <p className="text-xs text-zinc-500">+{item.weight} points</p>
                  </div>
                </div>
              ))}
          </div>

          <Button
            variant="outline"
            className="w-full mt-4 border-white/10 text-zinc-400 hover:text-white hover:bg-white/5"
            onClick={() => router.push(`/dashboard/locations/${locationId}/profile`)}
          >
            Complete Profile
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </motion.div>
      )}
    </div>
  );
}
