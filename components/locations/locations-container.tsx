"use client";

import { useState, useTransition, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { 
  RefreshCw, 
  AlertCircle, 
  MapPin, 
  Star, 
  MessageSquare, 
  AlertTriangle
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { LocationsSplitView } from "./locations-split-view";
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

  // Show error toast on mount if there's an error
  useEffect(() => {
    if (error && errorCode !== "NO_GOOGLE_ACCOUNT") {
      toast.error(error);
    }
  }, [error, errorCode]);

  // Calculate stats
  const stats = useMemo(() => calculateStats(initialLocations), [initialLocations]);

  // Helper function to identify specific error types from error messages
  const getErrorType = (errorMessage?: string): "TOKEN_EXPIRED" | "NO_GOOGLE_ACCOUNT" | null => {
    if (!errorMessage) return null;
    
    // Exact error message matching to avoid false positives
    const tokenExpiredMessages = [
      "Your Google account connection has expired. Please reconnect.",
      "Google token expired. Please reconnect your Google account.",
      "Invalid access token. Please reconnect your Google account.",
    ];
    
    const noGoogleAccountMessages = [
      "No Google account connected. Please connect your Google Business Profile first.",
    ];
    
    if (tokenExpiredMessages.includes(errorMessage)) {
      return "TOKEN_EXPIRED";
    }
    
    if (noGoogleAccountMessages.includes(errorMessage)) {
      return "NO_GOOGLE_ACCOUNT";
    }
    
    return null;
  };

  const handleSync = () => {
    startTransition(() => {
      syncLocationsAction({}).then((result) => {
        if (!result.success) {
          const errorType = getErrorType(result.error);
          
          // Show the original error message
          toast.error(result.error ?? "Failed to sync locations");
          
          // Only show reconnect message for specific, identified error types
          if (errorType === "TOKEN_EXPIRED" || errorType === "NO_GOOGLE_ACCOUNT") {
            toast.error("Please reconnect your Google account in Settings");
          }
        } else if (result.data) {
          toast.success(
            result.data.syncedCount
              ? `Successfully synced ${result.data.syncedCount} location${result.data.syncedCount > 1 ? "s" : ""}`
              : "Sync complete. No new locations found."
          );
          router.refresh();
        }
      }).catch((error) => {
        console.error("Sync error:", error);
        toast.error("An unexpected error occurred during sync");
      });
    });
  };

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)]">
      {/* Header Row - Title + Stats + Sync Button */}
      <div className="flex-shrink-0 space-y-4 pb-4">
        {/* Title & Sync */}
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

        {/* Summary Stats Bar - Compact */}
        {initialLocations.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="grid grid-cols-4 gap-2"
          >
            {/* Total */}
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/50 px-3 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-500/10">
                <MapPin className="h-4 w-4 text-blue-400" />
              </div>
              <div>
                <p className="text-lg font-bold text-white leading-none">{stats.total}</p>
                <p className="text-[10px] text-zinc-500">Locations</p>
              </div>
            </div>

            {/* Rating */}
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/50 px-3 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-amber-500/10">
                <Star className="h-4 w-4 text-amber-400" />
              </div>
              <div>
                <p className="text-lg font-bold text-white leading-none">
                  {stats.avgRating > 0 ? stats.avgRating.toFixed(1) : "—"}
                </p>
                <p className="text-[10px] text-zinc-500">Avg Rating</p>
              </div>
            </div>

            {/* Pending */}
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/50 px-3 py-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-orange-500/10">
                <MessageSquare className="h-4 w-4 text-orange-400" />
              </div>
              <div>
                <p className="text-lg font-bold text-white leading-none">{stats.totalPending}</p>
                <p className="text-[10px] text-zinc-500">Pending</p>
              </div>
            </div>

            {/* Attention */}
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/50 px-3 py-2">
              <div className={cn(
                "flex h-8 w-8 items-center justify-center rounded-md",
                stats.needsAttention > 0 ? "bg-red-500/10" : "bg-green-500/10"
              )}>
                <AlertTriangle className={cn(
                  "h-4 w-4",
                  stats.needsAttention > 0 ? "text-red-400" : "text-green-400"
                )} />
              </div>
              <div>
                <p className="text-lg font-bold text-white leading-none">{stats.needsAttention}</p>
                <p className="text-[10px] text-zinc-500">Attention</p>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Main Content - Split View */}
      <div className="flex-1 min-h-0">
        {errorCode === "TOKEN_EXPIRED" ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center h-full rounded-2xl border border-dashed border-amber-500/20 bg-amber-500/5 px-8 py-16 text-center"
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
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="h-full"
          >
            <LocationsSplitView
              locations={initialLocations}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
            />
          </motion.div>
        )}
      </div>
    </div>
  );
}
