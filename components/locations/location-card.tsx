"use client";

import { motion } from "framer-motion";
import { MapPin, Star, MessageSquare, ExternalLink, MoreHorizontal, Clock, CheckCircle2, AlertCircle, Info, TrendingUp } from "lucide-react";
import { calculateProfileStrength } from "@/lib/seo/profile-score";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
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

interface TimePeriod {
  openDay: string;
  closeDay: string;
  openTime?: { hours?: number; minutes?: number };
  closeTime?: { hours?: number; minutes?: number };
}

interface RegularHours {
  periods?: TimePeriod[] | null;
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
  phone?: string | null;
  websiteUrl?: string | null;
  regularHours?: RegularHours | null;
  description?: string | null;
}

interface LocationCardProps {
  location: LocationData;
  index: number;
}

export interface ServiceArea {
  businessType?: string;
  places?: {
    placeInfos?: Array<{ placeName: string }>;
  };
}

function formatAddress(address: Address | null, serviceArea?: ServiceArea): string {
  // Service Area Business (no physical address)
  if (serviceArea && !address) {
    if (serviceArea.businessType === "CUSTOMER_LOCATION_ONLY") {
      const places = serviceArea.places?.placeInfos;
      if (places?.length) {
        const names = places.slice(0, 2).map((p) => p.placeName).join(", ");
        return places.length > 2 ? `${names} +${places.length - 2}` : names;
      }
      return "Service Area";
    }
  }
  
  if (!address) return "No address";
  const parts: string[] = [];
  if (address.locality) parts.push(address.locality);
  if (address.administrativeArea) parts.push(address.administrativeArea);
  return parts.length > 0 ? parts.join(", ") : "No address";
}

// Get Open/Closed status
function getOpenStatus(regularHours: RegularHours | null | undefined): { isOpen: boolean; text: string } | null {
  if (!regularHours?.periods?.length) return null;

  const now = new Date();
  const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const today = days[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todayPeriods = regularHours.periods.filter(p => p.openDay === today);
  if (todayPeriods.length === 0) return { isOpen: false, text: "Closed today" };

  for (const period of todayPeriods) {
    const openHours = period.openTime?.hours ?? 0;
    const openMinutes = period.openTime?.minutes ?? 0;
    const closeHours = period.closeTime?.hours ?? 24;
    const closeMinutes = period.closeTime?.minutes ?? 0;
    
    const openTime = openHours * 60 + openMinutes;
    const closeTime = closeHours * 60 + closeMinutes;

    // Handle 24-hour business (openTime: 0, closeTime: 24*60)
    if (openHours === 0 && closeHours === 24) {
      return { isOpen: true, text: "Open 24h" };
    }

    if (currentMinutes >= openTime && currentMinutes < closeTime) {
      const closeFormatted = `${closeHours > 12 ? closeHours - 12 : closeHours}:${closeMinutes.toString().padStart(2, '0')} ${closeHours >= 12 ? 'PM' : 'AM'}`;
      return { isOpen: true, text: `Closes ${closeFormatted}` };
    }
  }

  // Find next opening
  const nextPeriod = todayPeriods.find(p => {
    const openMinutes = (p.openTime?.hours ?? 0) * 60 + (p.openTime?.minutes ?? 0);
    return currentMinutes < openMinutes;
  });

  if (nextPeriod) {
    const openHours = nextPeriod.openTime?.hours ?? 0;
    const openMinutes = nextPeriod.openTime?.minutes ?? 0;
    const openFormatted = `${openHours > 12 ? openHours - 12 : openHours}:${openMinutes.toString().padStart(2, '0')} ${openHours >= 12 ? 'PM' : 'AM'}`;
    return { isOpen: false, text: `Opens ${openFormatted}` };
  }

  return { isOpen: false, text: "Closed" };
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

// Profile score color
function getScoreColor(score: number) {
  if (score >= 85) return { bg: "bg-emerald-500", text: "text-emerald-400", bgLight: "bg-emerald-500/20" };
  if (score >= 70) return { bg: "bg-green-500", text: "text-green-400", bgLight: "bg-green-500/20" };
  if (score >= 50) return { bg: "bg-yellow-500", text: "text-yellow-400", bgLight: "bg-yellow-500/20" };
  return { bg: "bg-red-500", text: "text-red-400", bgLight: "bg-red-500/20" };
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
  
  const logoUrl = location.metadata?.logoUrl;
  const coverUrl = location.metadata?.coverUrl;
  
  const profileScore = calculateProfileStrength(location);
  const scoreColor = getScoreColor(profileScore.score);
  const openStatus = getOpenStatus(location.regularHours);

  return (
    <Link href={`/dashboard/locations/${location.id}/business-info`}>
      <motion.div
        variants={cardVariants}
        initial="hidden"
        animate="visible"
        custom={index}
        whileHover={{ y: -4 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className="group relative overflow-hidden rounded-xl border border-white/[0.06] bg-gradient-to-b from-zinc-900 to-zinc-950 shadow-lg shadow-black/20 transition-all duration-[250ms] ease-out hover:border-primary/30 hover:shadow-xl hover:shadow-black/30 cursor-pointer"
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
          
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-900/60 to-zinc-900/20" />
          <div className="absolute inset-0 bg-gradient-to-br from-black/10 via-transparent to-black/20" />
          
          {/* Health badge */}
          <div className="absolute right-3 top-3">
            <span className={`inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-black/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-sm ${health.textColor}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${health.color} shadow-sm`} />
              {health.label}
            </span>
          </div>

          {/* 3-dot menu */}
          <div className="absolute right-3 bottom-3 opacity-0 group-hover:opacity-100 transition-opacity">
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.preventDefault()}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 bg-black/40 backdrop-blur-sm text-white hover:bg-black/60"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="border-white/[0.08] bg-zinc-900/95 backdrop-blur-lg"
              >
                <DropdownMenuItem 
                  className="text-xs text-zinc-300 focus:bg-white/[0.06] focus:text-white"
                  onClick={(e) => {
                    e.preventDefault();
                    window.location.href = `/dashboard/locations/${location.id}/business-info`;
                  }}
                >
                  Edit Business Info
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="text-xs text-zinc-300 focus:bg-white/[0.06] focus:text-white"
                  onClick={(e) => {
                    e.preventDefault();
                    window.location.href = `/dashboard/reviews?location=${location.id}`;
                  }}
                >
                  Manage Reviews
                </DropdownMenuItem>
                <DropdownMenuItem 
                  className="text-xs text-zinc-300 focus:bg-white/[0.06] focus:text-white"
                  onClick={(e) => {
                    e.preventDefault();
                    window.location.href = `/dashboard/locations/${location.id}/rank-tracker`;
                  }}
                >
                  <TrendingUp className="h-3 w-3 mr-2" />
                  Rank Tracker
                </DropdownMenuItem>
                {location.metadata?.mapsUri && (
                  <>
                    <DropdownMenuSeparator className="bg-white/[0.06]" />
                    <DropdownMenuItem 
                      className="text-xs text-zinc-400 focus:bg-white/[0.06] focus:text-white"
                      onClick={(e) => {
                        e.preventDefault();
                        const mapsUri = location.metadata?.mapsUri;
                        if (mapsUri) window.open(mapsUri, '_blank');
                      }}
                    >
                      <ExternalLink className="h-3 w-3 mr-2" />
                      View on Google Maps
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════
            LOGO
        ═══════════════════════════════════════════════════════════════ */}
        <div className="absolute left-4 top-[98px] z-10">
          <div className="h-[60px] w-[60px] overflow-hidden rounded-full border-[3px] border-zinc-950 bg-zinc-900 shadow-lg shadow-black/40 ring-1 ring-white/[0.08] transition-all duration-300 group-hover:shadow-xl group-hover:ring-primary/30">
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
          <h3 className="text-base font-semibold leading-snug tracking-tight text-white line-clamp-1 group-hover:text-primary transition-colors">
            {location.locationName}
          </h3>

          {/* Category + Address */}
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

            {/* Open/Closed Status */}
            {openStatus && (
              <div className="flex items-center gap-1.5 text-[12px]">
                <Clock className="h-3 w-3 flex-shrink-0 opacity-60" />
                <span className={openStatus.isOpen ? "text-emerald-400" : "text-zinc-500"}>
                  {openStatus.isOpen && <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />}
                  {openStatus.text}
                </span>
              </div>
            )}
          </div>

          {/* Stats Row */}
          <div className="flex items-center gap-2">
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

          {/* Profile Score Bar with Breakdown */}
          <div className="pt-2 border-t border-white/[0.04]">
            <HoverCard openDelay={200} closeDelay={100}>
              <HoverCardTrigger asChild>
                <div className="cursor-help">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                      Profile Score
                      <Info className="w-3 h-3 text-zinc-600" />
                    </span>
                    <span className={`text-[11px] font-medium ${scoreColor.text}`}>
                      {profileScore.score}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${profileScore.score}%` }}
                      transition={{ duration: 0.8, delay: index * 0.1, ease: "easeOut" }}
                      className={`h-full rounded-full ${scoreColor.bg}`}
                    />
                  </div>
                </div>
              </HoverCardTrigger>
              <HoverCardContent 
                side="top" 
                align="center" 
                className="w-72 p-0 bg-zinc-900 border-zinc-800"
                onClick={(e) => e.preventDefault()}
              >
                <div className="p-3 border-b border-zinc-800">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white">SEO Profile Score</span>
                    <span className={`text-lg font-bold ${scoreColor.text}`}>{profileScore.score}%</span>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-1">Based on Google Business Profile SEO factors</p>
                </div>
                <div className="p-2 max-h-[200px] overflow-y-auto">
                  {profileScore.breakdown.map((item) => (
                    <div key={item.field} className="flex items-center gap-2 py-1.5 px-1">
                      {item.completed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      )}
                      <span className={`text-xs flex-1 ${item.completed ? 'text-zinc-400' : 'text-zinc-500'}`}>
                        {item.field}
                      </span>
                      <span className={`text-[10px] font-mono ${item.completed ? 'text-emerald-500' : 'text-zinc-600'}`}>
                        {item.earned}/{item.weight}
                      </span>
                    </div>
                  ))}
                </div>
                {profileScore.missingFields.length > 0 && (
                  <div className="p-2 border-t border-zinc-800 bg-zinc-900/50">
                    <p className="text-[10px] text-zinc-500">💡 Complete missing fields to improve your score</p>
                  </div>
                )}
              </HoverCardContent>
            </HoverCard>
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
