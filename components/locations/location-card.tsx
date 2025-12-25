"use client";

import { motion } from "framer-motion";
import { MapPin, Star, MessageSquare, ExternalLink, MoreHorizontal } from "lucide-react";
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
    return { label: "Excellent", color: "bg-emerald-500", textColor: "text-emerald-400", bgGlow: "from-emerald-500/20" };
  }
  if (ratingNum >= 4.0 && pendingCount <= 10) {
    return { label: "Good", color: "bg-green-500", textColor: "text-green-400", bgGlow: "from-green-500/20" };
  }
  if (ratingNum >= 3.5 || (ratingNum === 0 && pendingCount <= 5)) {
    return { label: "Fair", color: "bg-yellow-500", textColor: "text-yellow-400", bgGlow: "from-yellow-500/20" };
  }
  if (ratingNum >= 3.0 || pendingCount > 10) {
    return { label: "Attention", color: "bg-orange-500", textColor: "text-orange-400", bgGlow: "from-orange-500/20" };
  }
  return { label: "Critical", color: "bg-red-500", textColor: "text-red-400", bgGlow: "from-red-500/20" };
}

// Category gradient colors - returns full class names
function getCategoryStyle(category: string | null): { gradient: string; iconBg: string } {
  const cat = category?.toLowerCase() || "";
  
  if (cat.includes("coffee") || cat.includes("cafe")) {
    return { 
      gradient: "bg-gradient-to-b from-amber-900 via-amber-800/50 to-zinc-900",
      iconBg: "bg-gradient-to-br from-amber-700 to-amber-900"
    };
  }
  if (cat.includes("restaurant") || cat.includes("food")) {
    return { 
      gradient: "bg-gradient-to-b from-orange-900 via-orange-800/50 to-zinc-900",
      iconBg: "bg-gradient-to-br from-orange-700 to-orange-900"
    };
  }
  if (cat.includes("nightclub") || cat.includes("bar") || cat.includes("lounge")) {
    return { 
      gradient: "bg-gradient-to-b from-purple-900 via-purple-800/50 to-zinc-900",
      iconBg: "bg-gradient-to-br from-purple-700 to-purple-900"
    };
  }
  if (cat.includes("hotel") || cat.includes("resort")) {
    return { 
      gradient: "bg-gradient-to-b from-blue-900 via-blue-800/50 to-zinc-900",
      iconBg: "bg-gradient-to-br from-blue-700 to-blue-900"
    };
  }
  if (cat.includes("spa") || cat.includes("salon") || cat.includes("beauty")) {
    return { 
      gradient: "bg-gradient-to-b from-pink-900 via-pink-800/50 to-zinc-900",
      iconBg: "bg-gradient-to-br from-pink-700 to-pink-900"
    };
  }
  if (cat.includes("gym") || cat.includes("fitness")) {
    return { 
      gradient: "bg-gradient-to-b from-red-900 via-red-800/50 to-zinc-900",
      iconBg: "bg-gradient-to-br from-red-700 to-red-900"
    };
  }
  if (cat.includes("shop") || cat.includes("store") || cat.includes("retail")) {
    return { 
      gradient: "bg-gradient-to-b from-cyan-900 via-cyan-800/50 to-zinc-900",
      iconBg: "bg-gradient-to-br from-cyan-700 to-cyan-900"
    };
  }
  // Default
  return { 
    gradient: "bg-gradient-to-b from-zinc-700 via-zinc-800/50 to-zinc-900",
    iconBg: "bg-gradient-to-br from-zinc-600 to-zinc-800"
  };
}

// Category icon/emoji
function getCategoryIcon(category: string | null): string {
  const cat = category?.toLowerCase() || "";
  
  if (cat.includes("coffee") || cat.includes("cafe")) return "☕";
  if (cat.includes("restaurant") || cat.includes("food")) return "🍽️";
  if (cat.includes("nightclub") || cat.includes("bar") || cat.includes("lounge")) return "🍸";
  if (cat.includes("hotel") || cat.includes("resort")) return "🏨";
  if (cat.includes("spa") || cat.includes("salon") || cat.includes("beauty")) return "💆";
  if (cat.includes("gym") || cat.includes("fitness")) return "💪";
  if (cat.includes("shop") || cat.includes("store") || cat.includes("retail")) return "🛍️";
  return "🏢";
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
  const categoryStyle = getCategoryStyle(location.primaryCategory);
  const categoryIcon = getCategoryIcon(location.primaryCategory);
  const firstLetter = location.locationName.charAt(0).toUpperCase();
  
  // Get images from metadata
  const logoUrl = location.metadata?.logoUrl;
  const coverUrl = location.metadata?.coverUrl;

  return (
    <motion.div
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      custom={index}
      whileHover={{ scale: 1.02, y: -4 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="group relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 backdrop-blur-md transition-all duration-300 hover:border-white/20 hover:shadow-[0_8px_40px_rgba(0,0,0,0.4),0_0_30px_rgba(255,107,0,0.08)]"
    >
      {/* Cover header - with real image or gradient fallback */}
      <div className="relative h-28 overflow-hidden">
        {coverUrl ? (
          <>
            {/* Real cover image */}
            <img 
              src={coverUrl} 
              alt={`${location.locationName} cover`}
              className="h-full w-full object-cover"
            />
            {/* Overlay for readability */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-zinc-900" />
          </>
        ) : (
          /* Gradient fallback */
          <div className={`h-full w-full ${categoryStyle.gradient}`} />
        )}
        
        {/* Category icon floating */}
        <div className="absolute right-4 top-4 text-3xl opacity-60 drop-shadow-lg">
          {categoryIcon}
        </div>
        
        {/* Health badge */}
        <div className="absolute left-4 top-4 z-10">
          <span className={`inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-xs font-medium backdrop-blur-sm ${health.textColor}`}>
            <span className={`h-2 w-2 rounded-full ${health.color}`} />
            {health.label}
          </span>
        </div>

        {/* Logo - positioned at bottom, overlapping */}
        <div className="absolute -bottom-7 left-4 z-10">
          {logoUrl ? (
            /* Real logo image */
            <div className="h-14 w-14 overflow-hidden rounded-xl border-2 border-zinc-900 shadow-xl">
              <img 
                src={logoUrl} 
                alt={`${location.locationName} logo`}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            /* Letter fallback */
            <div className={`flex h-14 w-14 items-center justify-center rounded-xl border-2 border-zinc-900 ${categoryStyle.iconBg} shadow-xl`}>
              <span className="text-2xl font-bold text-white drop-shadow-lg">{firstLetter}</span>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="px-4 pb-4 pt-10">
        {/* Location name */}
        <h3 className="mb-1 text-lg font-semibold text-white line-clamp-1">
          {location.locationName}
        </h3>

        {/* Category badge */}
        {location.primaryCategory && (
          <span className="mb-3 inline-flex items-center rounded-md bg-white/10 px-2 py-0.5 text-xs text-zinc-300">
            {location.primaryCategory}
          </span>
        )}

        {/* Address */}
        <div className="mb-4 flex items-start gap-2 text-sm text-zinc-400">
          <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-zinc-500" />
          <span className="line-clamp-1">{formatAddress(location.address)}</span>
        </div>

        {/* Stats row */}
        <div className="mb-4 flex items-center gap-3">
          {/* Rating */}
          <div className="flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5">
            <Star
              className={`h-4 w-4 ${rating ? "fill-amber-400 text-amber-400" : "text-zinc-600"}`}
            />
            <span className="text-sm font-semibold text-white">
              {rating ?? "—"}
            </span>
          </div>

          {/* Reviews count */}
          <div className="flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5">
            <MessageSquare className="h-4 w-4 text-zinc-400" />
            <span className="text-sm text-zinc-300">
              {location.totalReviewCount ?? 0}
            </span>
          </div>

          {/* Pending badge */}
          {(location.pendingReviewsCount ?? 0) > 0 && (
            <div className="flex items-center gap-1.5 rounded-lg bg-orange-500/10 px-2.5 py-1.5">
              <span className="text-sm font-medium text-orange-400">
                {location.pendingReviewsCount} pending
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between border-t border-white/5 pt-3">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-3 text-sm font-medium text-primary hover:bg-primary/10 hover:text-primary"
            asChild
          >
            <Link href={`/dashboard/reviews?location=${location.id}`}>
              Manage Reviews
            </Link>
          </Button>

          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            {location.metadata?.mapsUri && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-zinc-400 hover:text-white"
                asChild
              >
                <a href={location.metadata.mapsUri} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-zinc-400 hover:text-white"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="border-white/10 bg-zinc-900"
              >
                <DropdownMenuItem className="text-zinc-300 focus:bg-white/10 focus:text-white">
                  Sync Reviews
                </DropdownMenuItem>
                <DropdownMenuItem className="text-zinc-300 focus:bg-white/10 focus:text-white">
                  View Analytics
                </DropdownMenuItem>
                <DropdownMenuItem className="text-zinc-300 focus:bg-white/10 focus:text-white">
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
