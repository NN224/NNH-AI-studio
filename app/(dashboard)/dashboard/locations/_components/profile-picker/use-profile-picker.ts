"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import {
  importGoogleProfilesAction,
  listGoogleProfilesAction,
  type ProfilePickerData,
} from "@/app/actions/profile-picker";
import { logError } from "@/lib/logger";

/** Chosen Google location id -> the account it was chosen from. */
type Selection = Readonly<Record<string, string>>;

interface ProfilePicker {
  data: ProfilePickerData | null;
  loadFailed: boolean;
  reload: () => void;
  selection: Selection;
  selectedCount: number;
  /** Chosen profiles that are live on Google: only these use the plan's room. */
  liveSelected: number;
  toggle: (accountId: string, googleLocationId: string) => void;
  importing: boolean;
  importSelection: () => Promise<void>;
}

function groupByAccount(
  selection: Selection,
): Array<{ accountId: string; googleLocationIds: string[] }> {
  const groups = Object.entries(selection).reduce<Record<string, string[]>>(
    (acc, [googleLocationId, accountId]) => ({
      ...acc,
      [accountId]: [...(acc[accountId] ?? []), googleLocationId],
    }),
    {},
  );
  return Object.entries(groups).map(([accountId, googleLocationIds]) => ({
    accountId,
    googleLocationIds,
  }));
}

/** Loads the live list each time the picker opens, and imports the choice. */
export function useProfilePicker(
  open: boolean,
  onImported: () => void,
): ProfilePicker {
  const t = useTranslations("profile_picker");
  const [data, setData] = useState<ProfilePickerData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [selection, setSelection] = useState<Selection>({});
  const [importing, setImporting] = useState(false);
  const [loadKey, setLoadKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setData(null);
    setLoadFailed(false);
    setSelection({});
    void listGoogleProfilesAction()
      .then((res) => {
        if (cancelled) return;
        if (res.success && res.data) setData(res.data);
        else setLoadFailed(true);
      })
      .catch((error: unknown) => {
        logError("Failed to list Google profiles:", error);
        if (!cancelled) setLoadFailed(true);
      });
    return (): void => {
      cancelled = true;
    };
  }, [open, loadKey]);

  const liveById = useMemo(
    () =>
      new Map(
        (data?.accounts ?? []).flatMap((a) =>
          a.result.ok
            ? a.result.profiles.map((p) => [p.googleLocationId, p.isLive])
            : [],
        ),
      ),
    [data],
  );
  const chosenIds = Object.keys(selection);
  const liveSelected = chosenIds.filter(
    (id) => liveById.get(id) === true,
  ).length;

  const toggle = useCallback((accountId: string, googleLocationId: string) => {
    setSelection((prev) => {
      if (prev[googleLocationId] === undefined) {
        return { ...prev, [googleLocationId]: accountId };
      }
      const { [googleLocationId]: _removed, ...rest } = prev;
      return rest;
    });
  }, []);

  const importSelection = useCallback(async (): Promise<void> => {
    setImporting(true);
    try {
      const res = await importGoogleProfilesAction({
        selections: groupByAccount(selection),
      });
      if (res.success && res.data) {
        // Counted together: a profile the account's first sync added a moment
        // ago is, to the customer, the one they just chose.
        toast.success(
          t("import_started", {
            count: res.data.importing + res.data.alreadyImported,
          }),
        );
        onImported();
      } else {
        toast.error(res.error ?? t("import_failed"));
      }
    } catch (error) {
      logError("Failed to import Google profiles:", error);
      toast.error(t("import_failed"));
    } finally {
      setImporting(false);
    }
  }, [selection, onImported, t]);

  return {
    data,
    loadFailed,
    reload: () => setLoadKey((k) => k + 1),
    selection,
    selectedCount: chosenIds.length,
    liveSelected,
    toggle,
    importing,
    importSelection,
  };
}
