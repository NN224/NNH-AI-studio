"use client";

import type React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { triggerLocationSync } from "@/app/actions/sync-enhanced";
import { toast } from "sonner";
import { logError } from "@/lib/logger";
import type { LocationData } from "../location-card";
import type { LocationPerformanceSummary } from "@/app/data/locations";
import { usePerformanceRefresh } from "./use-performance-refresh";
import { getOpenStatus, getStatusBadge } from "./helpers";
import { CommandCenterCardHeader } from "./command-center-card-header";
import { CommandCenterCardStats } from "./command-center-card-stats";
import { CommandCenterCardFooter } from "./command-center-card-footer";

interface CommandCenterCardProps {
  readonly location: LocationData;
  readonly performance?: LocationPerformanceSummary | null;
}

export function CommandCenterCard({
  location,
  performance: cachedPerformance,
}: CommandCenterCardProps): React.JSX.Element {
  const router = useRouter();
  const t = useTranslations("commandCenter");
  const locale = useLocale();
  const [isSyncing, setIsSyncing] = useState(false);
  const isPaused =
    location.pausedAt !== null && location.pausedAt !== undefined;
  const isDisconnected = location.isAccountConnected === false;
  const performance = usePerformanceRefresh({
    locationId: location.id,
    // No Google access without the account: keep the cached numbers.
    isPaused: isPaused || isDisconnected,
    cachedPerformance,
  });

  const rating =
    location.averageRating !== null &&
    location.averageRating !== undefined &&
    location.averageRating !== ""
      ? parseFloat(location.averageRating)
      : 0;
  const profilePercent = location.profilePercent ?? 0;
  const openStatus = getOpenStatus(
    location.regularHours,
    location.specialHours,
    locale,
    t,
  );
  const pendingReviews = location.pendingReviewsCount ?? 0;

  // Handle sync for this location
  const handleSync = async (): Promise<void> => {
    setIsSyncing(true);
    try {
      const result = await triggerLocationSync({
        locationId: location.id,
        syncReviews: true,
        syncMedia: false,
      });

      if (result.success) {
        toast.success(
          t("syncing_location", { location: location.locationName }),
        );
      } else {
        toast.error(result.error ?? t("sync_failed"));
      }
    } catch (err) {
      logError("Sync failed:", err);
      toast.error(t("sync_start_failed"));
    } finally {
      setIsSyncing(false);
    }
  };

  const statusBadge = getStatusBadge(pendingReviews, rating, profilePercent, t);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="h-full"
    >
      <Card
        size="compact"
        onClick={() =>
          router.push(`/dashboard/locations/${location.id}/overview`)
        }
        className="group h-full p-0 flex flex-col justify-between overflow-hidden cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-md hover:border-primary/40"
      >
        <div>
          <CommandCenterCardHeader
            location={location}
            isPaused={isPaused}
            isDisconnected={isDisconnected}
            isSyncing={isSyncing}
            statusBadge={statusBadge}
            openStatus={openStatus}
            onSync={() => void handleSync()}
          />
          <CommandCenterCardStats
            location={location}
            rating={rating}
            pendingReviews={pendingReviews}
            performance={performance}
            profilePercent={profilePercent}
          />
        </div>
        <CommandCenterCardFooter location={location} isPaused={isPaused} />
      </Card>
    </motion.div>
  );
}
