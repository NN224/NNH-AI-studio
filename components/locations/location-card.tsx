"use client";

import { motion } from "framer-motion";
import { MapPin, Star, MessageSquare, ExternalLink, MoreHorizontal, Settings2 } from "lucide-react";
import { calculateProfileStrength } from "@/lib/seo/profile-score";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";

interface Address {
  addressLines?: string[] | null;
  locality?: string | null;
  administrativeArea?: string | null;
  postalCode?: string | null;
  regionCode?: string | null;
}

interface Metadata {
  mapsUri?: string | null;
  placeId?: string | null;
  logoUrl?: string | null;
  coverUrl?: string | null;
}

export interface LocationData {
  id: string;
  locationName: string;
  storeCode?: string | null;
  address: Address | null;
  averageRating: string | null;
  totalReviewCount: number | null;
  primaryCategory: string | null;
  lastSyncAt: Date | null;
  isSyncing: boolean | null;
  pendingReviewsCount?: number;
  metadata?: Metadata | null;
  // For profile score calculation
  phone?: string | null;
  websiteUrl?: string | null;
  regularHours?: { periods?: unknown[] | null } | null;
}

interface LocationCardProps {
  location: LocationData;
  index: number;
}

function formatAddress(address: Address | null): string {
  if (!address) return "No address";
  const parts: string[] = [];
  if (address.addressLines?.length) parts.push(address.addressLines[0]);
  if (address.locality) parts.push(address.locality);
  if (address.administrativeArea) parts.push(address.administrativeArea);
  return parts.length > 0 ? parts.join(", ") : "No address";
}

// Health score calculation
function getHealthInfo(rating: string | null, pendingCount: number = 0) {
  const ratingNum = rating ? parseFloat(rating) : 0;
  
  if (ratingNum >= 4.5 && pendingCount <= 3) {
    return { label: "Excellent", color: "bg-emerald-500", textColor: "text-emerald-400" };
  }
  if (ratingNum >= 4.0 && pendingCount <= 10) {
    return { label: "Good", color: "bg-green-500", textColor: "text-green-400" };
  }
  if (ratingNum >= 3.5 || (ratingNum === 0 && pendingCount <= 5)) {
    return { label: "Fair", color: "bg-yellow-500", textColor: "text-yellow-400" };
  }
  if (ratingNum >= 3.0 || pendingCount > 10) {
    return { label: "Attention", color: "bg-orange-500", textColor: "text-orange-400" };
  }
  return { label: "Critical", color: "bg-red-500", textColor: "text-red-400" };
}

// Category gradient colors
function getCategoryGradient(category: string | null): string {
  const cat = category?.toLowerCase() || "";
  
  if (cat.includes("coffee") || cat.includes("cafe")) return "from-amber-600/80 to-amber-900/90";
  if (cat.includes("restaurant") || cat.includes("food")) return "from-orange-600/80 to-orange-900/90";
  if (cat.includes("nightclub") || cat.includes("bar") || cat.includes("lounge")) return "from-purple-600/80 to-purple-900/90";
  if (cat.includes("hotel") || cat.includes("resort")) return "from-blue-600/80 to-blue-900/90";
  if (cat.includes("spa") || cat.includes("salon") || cat.includes("beauty")) return "from-pink-600/80 to-pink-900/90";
  if (cat.includes("gym") || cat.includes("fitness")) return "from-red-600/80 to-red-900/90";
  if (cat.includes("shop") || cat.includes("store") || cat.includes("retail")) return "from-cyan-600/80 to-cyan-900/90";
  return "from-zinc-600/80 to-zinc-800/90";
}

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.05,
      duration: 0.4,
      ease: [0.25, 0.46, 0.45, 0.94] as const,
    },
  }),
};

export function LocationCard({ location, index }: LocationCardProps) {
  const rating = location.averageRating
    ? parseFloat(location.averageRating).toFixed(1)
    : null;
  const health = getHealthInfo(location.averageRating, location.pendingReviewsCount);
  const categoryGradient = getCategoryGradient(location.primaryCategory);
  const firstLetter = location.locationName.charAt(0).toUpperCase();
  
  // Get images from metadata
  const logoUrl = location.metadata?.logoUrl;
  const coverUrl = location.metadata?.coverUrl;
  
  // Calculate profile strength score
  const profileScore = calculateProfileStrength(location);
  const needsAttention = profileScore.score < 70;

  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      custom={index}
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="group relative overflow-hidden rounded-xl border border-white/[0.06] bg-gradient-to-b from-zinc-900 to-zinc-950 shadow-lg shadow-black/20 transition-all duration-[250ms] ease-out hover:border-white/[0.12] hover:shadow-xl hover:shadow-black/30"
    >
      {/* ═══════════════════════════════════════════════════════════════
          COVER SECTION
      ═══════════════════════════════════════════════════════════════ */}
      <div className="relative h-[130px] overflow-hidden">
        {coverUrl ? (
          <img 
            src={coverUrl} 
            alt=""
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className={`h-full w-full bg-gradient-to-br ${categoryGradient}`} />
        )}
        
        {/* Multi-layer gradient overlay for depth */}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-900/60 to-zinc-900/20" />
        <div className="absolute inset-0 bg-gradient-to-br from-black/10 via-transparent to-black/20" />
        
        {/* Health badge */}
        <div className="absolute right-3 top-3">
          <span className={`inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-black/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-sm ${health.textColor}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${health.color} shadow-sm`} />
            {health.label}
          </span>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          LOGO
      ═══════════════════════════════════════════════════════════════ */}
      <div className="absolute left-4 top-[98px] z-10">
        <div className="h-[60px] w-[60px] overflow-hidden rounded-full border-[3px] border-zinc-950 bg-zinc-900 shadow-lg shadow-black/40 ring-1 ring-white/[0.08] transition-shadow duration-300 group-hover:shadow-xl group-hover:shadow-black/50">
          {logoUrl ? (
            <img 
              src={logoUrl} 
              alt={location.locationName}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${categoryGradient}`}>
              <span className="text-xl font-bold text-white/90">{firstLetter}</span>
            </div>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          CONTENT
      ═══════════════════════════════════════════════════════════════ */}
      <div className="space-y-3 px-4 pb-4 pt-9">
        {/* Business Name */}
        <h3 className="text-base font-semibold leading-snug tracking-tight text-white line-clamp-1">
          {location.locationName}
        </h3>

        {/* Category + Address Stack */}
        <div className="space-y-2">
          {location.primaryCategory && (
            <span className="inline-flex items-center rounded-md bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-zinc-400">
              {location.primaryCategory}
            </span>
          )}

          <div className="flex items-center gap-1.5 text-[12px] text-zinc-500">
            <MapPin className="h-3 w-3 flex-shrink-0 opacity-60" />
            <span className="truncate">{formatAddress(location.address)}</span>
          </div>
        </div>

        {/* Stats Row */}
        <div className="flex items-center justify-between gap-2">
          {/* Left: Rating & Reviews */}
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-md bg-white/[0.03] px-2 py-1">
              <Star
                className={`h-3 w-3 ${rating ? "fill-amber-400 text-amber-400" : "text-zinc-600"}`}
              />
              <span className="text-xs font-medium text-white">
                {rating ?? "—"}
              </span>
            </div>

            <div className="flex items-center gap-1 rounded-md bg-white/[0.03] px-2 py-1">
              <MessageSquare className="h-3 w-3 text-zinc-500" />
              <span className="text-xs text-zinc-400">
                {location.totalReviewCount ?? 0}
              </span>
            </div>

            {(location.pendingReviewsCount ?? 0) > 0 && (
              <div className="flex items-center rounded-md bg-orange-500/10 px-2 py-1">
                <span className="text-[11px] font-medium text-orange-400">
                  {location.pendingReviewsCount} pending
                </span>
              </div>
            )}
          </div>

          {/* Right: Profile Strength Badge - Clickable */}
          <Link 
            href={`/dashboard/locations/${location.id}/business-info`}
            className={`
              flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium
              transition-all duration-200 hover:scale-105
              ${profileScore.score >= 85 
                ? "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20" 
                : profileScore.score >= 70 
                  ? "bg-green-500/10 text-green-400 hover:bg-green-500/20"
                  : profileScore.score >= 50 
                    ? "bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20"
                    : "bg-red-500/10 text-red-400 hover:bg-red-500/20"
              }
            `}
            title="Click to improve profile"
          >
            <span>{profileScore.score}%</span>
            <span className="opacity-70">·</span>
            <span>{profileScore.status.label}</span>
          </Link>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between border-t border-white/[0.04] pt-3">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              className="-ml-2 h-8 gap-1.5 px-2 text-xs font-medium text-primary/90 transition-colors hover:bg-primary/[0.08] hover:text-primary"
              asChild
            >
              <Link href={`/dashboard/reviews?location=${location.id}`}>
                <MessageSquare className="h-3.5 w-3.5" />
                Reviews
              </Link>
            </Button>

            {/* Edit Info Button - prominent when score is low */}
            <Button
              variant="ghost"
              size="sm"
              className={`relative h-8 gap-1.5 px-2 text-xs font-medium transition-colors ${
                needsAttention 
                  ? "text-orange-400 hover:bg-orange-500/10 hover:text-orange-300" 
                  : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-300"
              }`}
              asChild
            >
              <Link href={`/dashboard/locations/${location.id}/business-info`}>
                <Settings2 className="h-3.5 w-3.5" />
                Edit Info
                {needsAttention && (
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-orange-500 animate-pulse" />
                )}
              </Link>
            </Button>
          </div>

          <div className="flex items-center gap-0.5 opacity-0 transition-all duration-200 group-hover:opacity-100">
            {location.metadata?.mapsUri && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-zinc-500 transition-colors hover:bg-white/[0.05] hover:text-zinc-300"
                asChild
              >
                <a href={location.metadata.mapsUri} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-zinc-500 transition-colors hover:bg-white/[0.05] hover:text-zinc-300"
                >
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="border-white/[0.08] bg-zinc-900/95 backdrop-blur-lg"
              >
                <DropdownMenuItem className="text-xs text-zinc-400 focus:bg-white/[0.06] focus:text-white">
                  Sync Reviews
                </DropdownMenuItem>
                <DropdownMenuItem className="text-xs text-zinc-400 focus:bg-white/[0.06] focus:text-white">
                  View Analytics
                </DropdownMenuItem>
                <DropdownMenuItem className="text-xs text-zinc-400 focus:bg-white/[0.06] focus:text-white">
                  Edit Settings
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
