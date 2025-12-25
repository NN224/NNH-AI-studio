"use client";

import { useState, useTransition, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { 
  RefreshCw, 
  Search, 
  AlertCircle, 
  MapPin, 
  Star, 
  MessageSquare, 
  AlertTriangle,
  ArrowUpDown,
  ChevronDown
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LocationsGrid } from "./locations-grid";
import { EmptyLocationsState } from "./empty-state";
import { syncLocationsAction } from "@/app/actions/locations";
import type { LocationData } from "./location-card";
import Link from "next/link";

interface LocationsContainerProps {
  initialLocations: LocationData[];
  hasGoogleAccount: boolean;
  error?: string;
  errorCode?: "NO_AUTH" | "NO_GOOGLE_ACCOUNT" | "TOKEN_EXPIRED" | "SYNC_ERROR";
}

type SortOption = "name" | "rating-high" | "rating-low" | "reviews" | "pending";

const sortOptions: { value: SortOption; label: string }[] = [
  { value: "name", label: "Name A-Z" },
  { value: "rating-high", label: "Rating (High to Low)" },
  { value: "rating-low", label: "Rating (Low to High)" },
  { value: "reviews", label: "Most Reviews" },
  { value: "pending", label: "Most Pending" },
];

// Calculate summary stats
function calculateStats(locations: LocationData[]) {
  const total = locations.length;
  const locationsWithRating = locations.filter(l => l.averageRating);
  const avgRating = locationsWithRating.length > 0 
    ? locationsWithRating.reduce((sum, loc) => sum + parseFloat(loc.averageRating!), 0) / locationsWithRating.length
    : 0;
  
  const totalPending = locations.reduce((sum, loc) => {
    return sum + (loc.pendingReviewsCount ?? 0);
  }, 0);
  
  const needsAttention = locations.filter(loc => {
    const rating = loc.averageRating ? parseFloat(loc.averageRating) : 5;
    const pending = loc.pendingReviewsCount ?? 0;
    return rating < 4.0 || pending > 10;
  }).length;

  return { total, avgRating, totalPending, needsAttention };
}

export function LocationsContainer({
  initialLocations,
  hasGoogleAccount,
  error,
  errorCode,
}: LocationsContainerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("name");

  // Show error toast on mount if there's an error
  useEffect(() => {
    if (error && errorCode !== "NO_GOOGLE_ACCOUNT") {
      toast.error(error);
    }
  }, [error, errorCode]);

  // Calculate stats
  const stats = useMemo(() => calculateStats(initialLocations), [initialLocations]);

  // Filter and sort locations
  const filteredLocations = useMemo(() => {
    let result = [...initialLocations];
    
    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (location) =>
          location.locationName.toLowerCase().includes(query) ||
          location.storeCode?.toLowerCase().includes(query) ||
          location.primaryCategory?.toLowerCase().includes(query)
      );
    }
    
    // Sort
    result.sort((a, b) => {
      switch (sortBy) {
        case "name":
          return a.locationName.localeCompare(b.locationName);
        case "rating-high":
          return (parseFloat(b.averageRating || "0")) - (parseFloat(a.averageRating || "0"));
        case "rating-low":
          return (parseFloat(a.averageRating || "0")) - (parseFloat(b.averageRating || "0"));
        case "reviews":
          return (b.totalReviewCount || 0) - (a.totalReviewCount || 0);
        case "pending":
          return (b.pendingReviewsCount || 0) - (a.pendingReviewsCount || 0);
        default:
          return 0;
      }
    });
    
    return result;
  }, [initialLocations, searchQuery, sortBy]);

  const handleSync = () => {
    startTransition(async () => {
      const result = await syncLocationsAction();

      if (!result.success) {
        toast.error(result.error ?? "Failed to sync locations");
        if (
          result.errorCode === "TOKEN_EXPIRED" ||
          result.errorCode === "NO_GOOGLE_ACCOUNT"
        ) {
          toast.error("Please reconnect your Google account in Settings");
        }
      } else {
        toast.success(
          result.syncedCount
            ? `Successfully synced ${result.syncedCount} location${result.syncedCount > 1 ? "s" : ""}`
            : "Sync complete. No new locations found."
        );
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Locations
          </h1>
          <p className="text-sm text-zinc-400">
            Manage your Google Business Profile locations
          </p>
        </div>

        {hasGoogleAccount && (
          <Button
            onClick={handleSync}
            disabled={isPending}
            className="group gap-2 bg-primary text-white shadow-[0_0_15px_rgba(255,107,0,0.2)] transition-all hover:bg-primary/90 hover:shadow-[0_0_25px_rgba(255,107,0,0.4)]"
          >
            <RefreshCw
              className={cn("h-4 w-4", isPending && "animate-spin")}
            />
            {isPending ? "Syncing..." : "Sync Now"}
          </Button>
        )}
      </motion.div>

      {/* Summary Stats Bar */}
      {initialLocations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          {/* Total Locations */}
          <div className="rounded-xl border border-white/10 bg-zinc-900/50 p-4 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                <MapPin className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.total}</p>
                <p className="text-xs text-zinc-500">Total</p>
              </div>
            </div>
          </div>

          {/* Average Rating */}
          <div className="rounded-xl border border-white/10 bg-zinc-900/50 p-4 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
                <Star className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">
                  {stats.avgRating > 0 ? stats.avgRating.toFixed(1) : "—"}
                </p>
                <p className="text-xs text-zinc-500">Avg Rating</p>
              </div>
            </div>
          </div>

          {/* Pending Reviews */}
          <div className="rounded-xl border border-white/10 bg-zinc-900/50 p-4 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10">
                <MessageSquare className="h-5 w-5 text-orange-400" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.totalPending}</p>
                <p className="text-xs text-zinc-500">Pending</p>
              </div>
            </div>
          </div>

          {/* Needs Attention */}
          <div className="rounded-xl border border-white/10 bg-zinc-900/50 p-4 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className={cn(
                "flex h-10 w-10 items-center justify-center rounded-lg",
                stats.needsAttention > 0 ? "bg-red-500/10" : "bg-green-500/10"
              )}>
                <AlertTriangle className={cn(
                  "h-5 w-5",
                  stats.needsAttention > 0 ? "text-red-400" : "text-green-400"
                )} />
              </div>
              <div>
                <p className="text-2xl font-bold text-white">{stats.needsAttention}</p>
                <p className="text-xs text-zinc-500">Need Attention</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Toolbar */}
      {initialLocations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          {/* Search */}
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              type="search"
              placeholder="Search locations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 border-white/10 bg-zinc-900/50 pl-10 text-white placeholder:text-zinc-500 focus-visible:border-primary focus-visible:ring-primary/50"
            />
          </div>

          {/* Sort dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="gap-2 border-white/10 bg-zinc-900/50 text-zinc-300 hover:bg-zinc-800 hover:text-white"
              >
                <ArrowUpDown className="h-4 w-4" />
                {sortOptions.find(o => o.value === sortBy)?.label}
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="border-white/10 bg-zinc-900"
            >
              {sortOptions.map((option) => (
                <DropdownMenuItem
                  key={option.value}
                  onClick={() => setSortBy(option.value)}
                  className={cn(
                    "text-zinc-300 focus:bg-white/10 focus:text-white",
                    sortBy === option.value && "bg-white/5 text-white"
                  )}
                >
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </motion.div>
      )}

      {/* Content */}
      {errorCode === "TOKEN_EXPIRED" ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-amber-500/20 bg-amber-500/5 px-8 py-16 text-center"
        >
          <div className="relative mb-6">
            <div className="absolute inset-0 rounded-full bg-amber-500/20 blur-xl" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-amber-500/20 bg-zinc-900/80">
              <AlertCircle className="h-10 w-10 text-amber-500" />
            </div>
          </div>
          <h3 className="mb-2 text-xl font-semibold text-white">
            Connection Expired
          </h3>
          <p className="mb-6 max-w-md text-sm text-zinc-400">
            Your Google Business Profile connection has expired. Please reconnect to continue managing your locations.
          </p>
          <Button
            className="gap-2 bg-primary text-white shadow-[0_0_15px_rgba(255,107,0,0.2)] hover:bg-primary/90"
            asChild
          >
            <Link href="/dashboard/settings?tab=integrations">
              Reconnect Google Account
            </Link>
          </Button>
        </motion.div>
      ) : initialLocations.length === 0 ? (
        <EmptyLocationsState hasGoogleAccount={hasGoogleAccount} />
      ) : filteredLocations.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-zinc-900/30 px-8 py-16 text-center"
        >
          <Search className="mb-4 h-10 w-10 text-zinc-600" />
          <h3 className="mb-2 text-lg font-semibold text-white">
            No Results Found
          </h3>
          <p className="mb-4 text-sm text-zinc-400">
            No locations match &quot;{searchQuery}&quot;
          </p>
          <Button
            variant="outline"
            onClick={() => setSearchQuery("")}
            className="border-white/10 text-zinc-300 hover:bg-white/5 hover:text-white"
          >
            Clear Search
          </Button>
        </motion.div>
      ) : (
        <LocationsGrid locations={filteredLocations} />
      )}

      {/* Footer stats */}
      {filteredLocations.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex items-center justify-between text-xs text-zinc-500"
        >
          <span>
            Showing {filteredLocations.length} of {initialLocations.length}{" "}
            location{initialLocations.length !== 1 ? "s" : ""}
          </span>
          {initialLocations[0]?.lastSyncAt && (
            <span>
              Last synced:{" "}
              {new Date(initialLocations[0].lastSyncAt).toLocaleDateString(
                "en-US",
                {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                }
              )}
            </span>
          )}
        </motion.div>
      )}
    </div>
  );
}
