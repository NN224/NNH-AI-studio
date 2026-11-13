"use client";

import type React from "react";
import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { signInWithGoogleAction } from "@/app/actions/auth";
import { PROFILE_PICKER_HREF } from "@/lib/locations/add-location-action";
import { logError } from "@/lib/logger";
import type { ProfilePickerData } from "@/app/actions/profile-picker";
import { ProfilePickerAccount } from "./profile-picker-account";
import { useProfilePicker } from "./use-profile-picker";

interface ProfilePickerDialogProps {
  open: boolean;
  onClose: () => void;
  /** The import was accepted: the page shows its fetching state and refreshes. */
  onImported: () => void;
}

function RoomLine({
  data,
  liveSelected,
}: {
  data: ProfilePickerData;
  liveSelected: number;
}): React.JSX.Element {
  const t = useTranslations("profile_picker");
  const tl = useTranslations("locations");
  if (data.room === null) {
    return <p className="text-xs text-ui-7">{t("room_unlimited")}</p>;
  }
  const left = Math.max(0, data.room - liveSelected);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-ui-7">
      <p>{left > 0 ? t("room_left", { count: left }) : t("room_full")}</p>
      {left === 0 && (
        <Button variant="outline" size="xs" asChild>
          <Link href={data.fullAction.href}>
            {tl(`add_action_${data.fullAction.kind}`)}
          </Link>
        </Button>
      )}
    </div>
  );
}

function PickerSkeleton(): React.JSX.Element {
  return (
    <div className="space-y-2" aria-hidden="true">
      <Skeleton className="h-4 w-48" />
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-16 rounded-lg" />
      ))}
    </div>
  );
}

/** Lists every connected Google account's profiles; imports what is chosen. */
export function ProfilePickerDialog({
  open,
  onClose,
  onImported,
}: ProfilePickerDialogProps): React.JSX.Element {
  const t = useTranslations("profile_picker");
  const picker = useProfilePicker(open, onImported);
  const [connecting, setConnecting] = useState(false);

  const connectAnother = async (): Promise<void> => {
    setConnecting(true);
    try {
      const res = await signInWithGoogleAction({
        nextPath: PROFILE_PICKER_HREF,
      });
      if (res.success && res.data?.authUrl) {
        window.location.href = res.data.authUrl;
        return;
      }
      logError("Failed to get the Google auth URL:", res.error);
    } catch (error) {
      logError("Failed to start Google connection:", error);
    }
    setConnecting(false);
  };

  const { data } = picker;
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-2xl">
        <DialogHeader className="text-start sm:text-start">
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        {data !== null && (
          <RoomLine data={data} liveSelected={picker.liveSelected} />
        )}

        <div
          className="-mx-6 min-h-0 flex-1 space-y-6 overflow-y-auto px-6"
          aria-busy={data === null && !picker.loadFailed}
        >
          {picker.loadFailed ? (
            <div className="space-y-2 text-xs text-ui-7">
              <p>{t("load_failed")}</p>
              <Button variant="outline" size="sm" onClick={picker.reload}>
                {t("retry")}
              </Button>
            </div>
          ) : data === null ? (
            <PickerSkeleton />
          ) : data.accounts.length === 0 ? (
            <p className="text-xs text-ui-7">{t("no_accounts")}</p>
          ) : (
            data.accounts.map((section) => (
              <ProfilePickerAccount
                key={section.id}
                section={section}
                selection={picker.selection}
                liveSelected={picker.liveSelected}
                room={data.room}
                onToggle={picker.toggle}
              />
            ))
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => void connectAnother()}
            disabled={connecting}
          >
            {connecting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            {t("connect_another")}
          </Button>
          <Button
            onClick={() => void picker.importSelection()}
            disabled={picker.selectedCount === 0 || picker.importing}
          >
            {picker.importing && <Loader2 className="size-4 animate-spin" />}
            {picker.selectedCount === 0
              ? t("import_none")
              : t("import", { count: picker.selectedCount })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
