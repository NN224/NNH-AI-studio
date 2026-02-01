// components/locations/business-preview.tsx
"use client";

import { motion } from "framer-motion";
import { useTranslations } from "next-intl";
import {
  Star,
  MapPin,
  Phone,
  Globe,
  Clock,
  ChevronRight,
  Navigation,
  MessageSquare,
  Share2,
  Bookmark,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PreviewData {
  locationName: string;
  primaryCategory: string | null;
  address: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    regionCode?: string | null;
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
  averageRating?: string | null;
  totalReviewCount?: number | null;
  metadata?: {
    logoUrl?: string | null;
    coverUrl?: string | null;
  } | null;
}

interface BusinessPreviewProps {
  data: PreviewData;
}

// Format address for display
function formatAddress(address: PreviewData["address"]): string {
  if (!address) return "";
  const parts = [
    ...(address.addressLines || []),
    address.locality,
    address.administrativeArea,
  ].filter(Boolean);
  return parts.join(", ");
}

// Get current day's hours
function getTodayHours(regularHours: PreviewData["regularHours"]): string {
  if (!regularHours?.periods || regularHours.periods.length === 0) {
    return "Hours not set";
  }

  const days = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
  ];
  const today = days[new Date().getDay()];

  const todayPeriods = regularHours.periods.filter((p) => p?.openDay === today);

  if (todayPeriods.length === 0) {
    return "Closed today";
  }

  const formatTime = (
    time: { hours?: number; minutes?: number } | null | undefined,
  ): string => {
    if (!time || typeof time.hours !== "number") return "";
    const h = time.hours;
    const m = time.minutes || 0;
    const ampm = h >= 12 ? "PM" : "AM";
    const hour = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
  };

  return todayPeriods
    .map((p) => `${formatTime(p.openTime)} - ${formatTime(p.closeTime)}`)
    .join(", ");
}

// Check if currently open
function isOpenNow(regularHours: PreviewData["regularHours"]): boolean {
  if (!regularHours?.periods || regularHours.periods.length === 0) {
    return false;
  }

  const now = new Date();
  const days = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
  ];
  const today = days[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  return regularHours.periods.some((p) => {
    if (p?.openDay !== today) return false;

    const openMinutes =
      (p.openTime?.hours || 0) * 60 + (p.openTime?.minutes || 0);
    const closeMinutes =
      (p.closeTime?.hours || 0) * 60 + (p.closeTime?.minutes || 0);

    return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
  });
}

/**
 * BusinessPreview Component
 *
 * Displays a preview card of a business location with its hours, rating, and status.
 *
 * @param {Object} props - Component props
 * @param {Object} props.data - The business location data containing name, hours, rating, etc.
 *
 * @description
 * Renders a Google Maps-like preview card showing business information including:
 * - Location name and rating
 * - Current open/closed status with today's hours
 * - Business metadata (cover image, logo, etc.)
 * - Review and action links
 *
 * @returns {JSX.Element} A preview card component displaying business information
 *
 * @example
 * ```tsx
 * <BusinessPreview
 *   data={{
 *     locationName: "My Business",
 *     averageRating: "4.5",
 *     totalReviewCount: 123,
 *     regularHours: { periods: [...] }
 *   }}
 * />
 * ```
 */
export function BusinessPreview({ data }: BusinessPreviewProps) {
  const t = useTranslations("businessPreview");

  // Safely parse rating with validation
  const rating = data.averageRating
    ? (() => {
        const parsed = parseFloat(data.averageRating);
        return isNaN(parsed) ? null : parsed.toFixed(1);
      })()
    : null;

  const isOpen = isOpenNow(data.regularHours);
  const todayHours = getTodayHours(data.regularHours);
  // Defensively check locationName before calling charAt
  const firstLetter =
    data.locationName && data.locationName.length > 0
      ? data.locationName.charAt(0).toUpperCase()
      : "?";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/80 shadow-2xl"
    >
      {/* Header - Simulating Google Maps Card */}
      <div className="relative">
        {/* Cover Image */}
        <div className="h-32 w-full bg-gradient-to-br from-zinc-700 to-zinc-800">
          {data.metadata?.coverUrl && (
            <img
              src={data.metadata.coverUrl}
              alt=""
              className="h-full w-full object-cover"
            />
          )}
        </div>

        {/* Logo/Avatar */}
        <div className="absolute -bottom-8 left-4">
          <div className="h-16 w-16 overflow-hidden rounded-full border-4 border-zinc-900 bg-zinc-800 shadow-lg">
            {data.metadata?.logoUrl ? (
              <img
                src={data.metadata.logoUrl}
                alt={data.locationName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-primary/20">
                <span className="text-xl font-bold text-primary">
                  {firstLetter}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Action buttons (top right) */}
        <div className="absolute right-3 top-3 flex gap-1">
          <button className="rounded-full bg-white/90 p-2 text-zinc-700 shadow-lg backdrop-blur-sm">
            <Share2 className="h-4 w-4" />
          </button>
          <button className="rounded-full bg-white/90 p-2 text-zinc-700 shadow-lg backdrop-blur-sm">
            <Bookmark className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 pb-4 pt-10">
        {/* Business Name & Category */}
        <h3 className="text-lg font-semibold text-white">
          {data.locationName}
        </h3>
        {data.primaryCategory && (
          <p className="text-sm text-zinc-400">{data.primaryCategory}</p>
        )}

        {/* Rating */}
        <div className="mt-2 flex items-center gap-2">
          {rating ? (
            <>
              <span className="text-sm font-medium text-white">{rating}</span>
              <div className="flex">
                {(() => {
                  const ratingNum = parseFloat(rating);
                  if (isNaN(ratingNum)) return null;
                  return [1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={cn(
                        "h-4 w-4",
                        star <= Math.round(ratingNum)
                          ? "fill-amber-400 text-amber-400"
                          : "text-zinc-600",
                      )}
                    />
                  ));
                })()}
              </div>
              <span className="text-sm text-zinc-500">
                ({data.totalReviewCount || 0})
              </span>
            </>
          ) : (
            <span className="text-sm text-zinc-500">{t("no_reviews_yet")}</span>
          )}
        </div>

        {/* Open/Closed Status */}
        <div className="mt-3 flex items-center gap-2">
          <span
            className={cn(
              "text-sm font-medium",
              isOpen ? "text-emerald-400" : "text-red-400",
            )}
          >
            {isOpen ? "Open now" : "Closed"}
          </span>
          <span className="text-zinc-500">·</span>
          <span className="text-sm text-zinc-400">{todayHours}</span>
        </div>

        {/* Action Buttons Row */}
        <div className="mt-4 flex gap-2">
          <button className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-blue-600 py-2.5 text-sm font-medium text-white">
            <Navigation className="h-4 w-4" />
            Directions
          </button>
          <button className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/20 py-2.5 text-sm font-medium text-white">
            <MessageSquare className="h-4 w-4" />
            Message
          </button>
          {data.phone && (
            <button className="flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/20 py-2.5 text-sm font-medium text-white">
              <Phone className="h-4 w-4" />
              Call
            </button>
          )}
        </div>

        {/* Info Rows */}
        <div className="mt-4 space-y-3">
          {/* Address */}
          {data.address && (
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 flex-shrink-0 text-zinc-500" />
              <span className="text-sm text-zinc-300">
                {formatAddress(data.address)}
              </span>
            </div>
          )}

          {/* Hours */}
          {data.regularHours?.periods &&
            data.regularHours.periods.length > 0 && (
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 flex-shrink-0 text-zinc-500" />
                <div className="flex flex-1 items-center justify-between">
                  <span className="text-sm text-zinc-300">{todayHours}</span>
                  <ChevronRight className="h-4 w-4 text-zinc-500" />
                </div>
              </div>
            )}

          {/* Phone */}
          {data.phone && (
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 flex-shrink-0 text-zinc-500" />
              <span className="text-sm text-zinc-300">{data.phone}</span>
            </div>
          )}

          {/* Website */}
          {data.websiteUrl && (
            <div className="flex items-center gap-3">
              <Globe className="h-5 w-5 flex-shrink-0 text-zinc-500" />
              <span className="text-sm text-blue-400 truncate">
                {data.websiteUrl}
              </span>
            </div>
          )}
        </div>

        {/* Description */}
        {data.description && (
          <div className="mt-4 border-t border-white/5 pt-4">
            <p className="text-sm leading-relaxed text-zinc-400">
              {data.description}
            </p>
          </div>
        )}
      </div>

      {/* Footer - Google branding simulation */}
      <div className="border-t border-white/5 bg-zinc-900/50 px-4 py-3">
        <p className="text-center text-xs text-zinc-500">
          Preview of how your business appears on Google
        </p>
      </div>
    </motion.div>
  );
}
