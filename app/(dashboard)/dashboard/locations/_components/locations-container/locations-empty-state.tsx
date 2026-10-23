"use client";

import { useCallback } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { disconnectGoogleAction } from "@/app/actions/auth";
import { logError } from "@/lib/logger";
import { EmptyLocationsState } from "@/components/locations/empty-state";
import { LocationClaimConflictsNotice } from "../location-claim-conflicts-notice";

export function LocationsEmptyState({
  hasGoogleAccount,
}: {
  hasGoogleAccount: boolean;
}): React.JSX.Element {
  const t = useTranslations("locations");

  // Handle disconnect - redirect to onboarding
  const handleDisconnect = useCallback(async (): Promise<void> => {
    try {
      await disconnectGoogleAction();
      window.location.href = "/onboarding";
    } catch (err) {
      logError("Failed to disconnect:", err);
      toast.error(t("failed_to_disconnect"));
    }
  }, [t]);

  // Handle contact support
  const handleContactSupport = useCallback(() => {
    window.open(
      "mailto:support@nnh.ai?subject=Google Business Profile Issue",
      "_blank",
    );
  }, []);

  return (
    <div className="space-y-6">
      <LocationClaimConflictsNotice />
      <EmptyLocationsState
        hasGoogleAccount={hasGoogleAccount}
        onDisconnect={handleDisconnect}
        onContactSupport={handleContactSupport}
      />
    </div>
  );
}
