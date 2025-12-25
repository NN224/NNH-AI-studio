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
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <LocationsSplitView
            locations={initialLocations}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        </motion.div>
      )}

      {/* Last Synced */}
      {initialLocations.length > 0 && initialLocations[0]?.lastSyncAt && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-right text-xs text-zinc-500"
        >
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
        </motion.div>
      )}
    </div>
  );
}
