"use client";

import { useCallback } from "react";
import Link from "next/link";
import { ListChecks } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { disconnectGoogleAction } from "@/app/actions/auth";
import { logError } from "@/lib/logger";
import { EmptyLocationsState } from "@/components/locations/empty-state";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PROFILE_PICKER_HREF } from "@/lib/locations/add-location-action";
import { LocationClaimConflictsNotice } from "../location-claim-conflicts-notice";

export function LocationsEmptyState({
  hasGoogleAccount,
  hasUnimported,
}: {
  hasGoogleAccount: boolean;
  /** Google has profiles the customer has not chosen yet: offer the picker. */
  hasUnimported: boolean;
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

  if (hasGoogleAccount && hasUnimported) {
    return (
      <div className="space-y-6">
        <LocationClaimConflictsNotice />
        <EmptyState
          icon={ListChecks}
          bordered
          title={t("empty_choose_title")}
          description={t("empty_choose_description")}
          actions={
            <Button variant="outline" asChild>
              <Link href={PROFILE_PICKER_HREF} scroll={false}>
                {t("empty_choose_action")}
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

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
