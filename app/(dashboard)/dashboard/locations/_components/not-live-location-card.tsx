"use client";

import { useState, useTransition } from "react";
import type React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ExternalLink, MapPin } from "lucide-react";
import { toast } from "sonner";
import { deleteLocationAction } from "@/app/actions/location-settings";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { LocationData } from "./location-card";
import { formatAddress } from "./command-center-card/helpers";

const GOOGLE_BUSINESS_PROFILE_MANAGER = "https://business.google.com/locations";

/** Two-step removal: the profile goes to the "removed" list and can be restored there. */
function RemoveFromList({
  locationId,
}: {
  locationId: string;
}): React.JSX.Element {
  const t = useTranslations("location_not_live");
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  const remove = (): void => {
    startTransition(async () => {
      const result = await deleteLocationAction({ locationId });
      if (!result.success) {
        toast.error(result.error ?? t("remove_failed"));
        return;
      }
      toast.success(t("removed"));
      router.refresh();
    });
  };

  if (!confirming) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
        {t("remove")}
      </Button>
    );
  }
  return (
    <>
      <Button
        variant="destructive"
        size="sm"
        onClick={remove}
        disabled={pending}
      >
        {t("remove_confirm")}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setConfirming(false)}
        disabled={pending}
      >
        {t("cancel")}
      </Button>
    </>
  );
}

/**
 * A location Google does not report live (verification required, or
 * suspended / disabled). Imported so the owner sees it, never activated:
 * no stats, no sync, no link into its tabs. It activates by itself once a
 * sync finds it live.
 */
export function NotLiveLocationCard({
  location,
}: {
  readonly location: LocationData;
}): React.JSX.Element {
  const t = useTranslations("location_not_live");
  const tCard = useTranslations("commandCenter");
  const tAccount = useTranslations("account_sync");

  return (
    <Card size="compact" className="h-full gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-foreground line-clamp-1">
            {location.locationName}
          </h3>
          {location.primaryCategory && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {location.primaryCategory}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {location.isAccountConnected === false && (
            <Badge
              variant="outline"
              className="border-warning/40 bg-warning-bg/10 text-warning"
            >
              {tAccount("badge")}
            </Badge>
          )}
          <Badge variant="outline">{t("badge")}</Badge>
        </div>
      </div>

      <p className="flex items-center gap-1 text-xs text-muted-foreground min-w-0">
        <MapPin className="size-3 shrink-0" aria-hidden="true" />
        <span className="truncate" dir="auto">
          {formatAddress(location.address, tCard)}
        </span>
      </p>

      <p className="text-sm text-ui-7 leading-relaxed">{t("body")}</p>

      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" asChild>
          <a
            href={GOOGLE_BUSINESS_PROFILE_MANAGER}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink className="size-3.5" aria-hidden="true" />
            {t("open_gbp")}
          </a>
        </Button>
        <RemoveFromList locationId={location.id} />
      </div>
    </Card>
  );
}
