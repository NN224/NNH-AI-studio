"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getRemovedLocationsAction,
  restoreRemovedLocationAction,
  type RemovedLocationRecord,
} from "@/app/actions/removed-locations";

export function RemovedLocationsNotice(): React.JSX.Element | null {
  const router = useRouter();
  const t = useTranslations("removedLocations");
  const [removedLocations, setRemovedLocations] = useState<
    RemovedLocationRecord[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const fetchRemovedLocations = useCallback(async () => {
    try {
      const res = await getRemovedLocationsAction();
      if (res?.success && Array.isArray(res.data)) {
        setRemovedLocations(res.data);
      }
    } catch {
      // Ignore background fetch errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRemovedLocations();
  }, [fetchRemovedLocations]);

  const handleRestore = async (googleLocationId: string) => {
    setRestoringId(googleLocationId);
    try {
      const res = await restoreRemovedLocationAction({ googleLocationId });
      if (res?.success) {
        toast.success(t("restored"));
        setRemovedLocations((prev) =>
          prev.filter((loc) => loc.googleLocationId !== googleLocationId),
        );
        router.refresh();
      } else {
        toast.error(res?.error ?? t("failed"));
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t("failed"),
      );
    } finally {
      setRestoringId(null);
    }
  };

  if (loading || removedLocations.length === 0) {
    return null;
  }

  return (
    <div className="pt-3 border-t border-white/5 text-xs text-zinc-500">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="font-medium text-zinc-400">
          {t("notice", { count: removedLocations.length })}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {removedLocations.map((loc) => (
            <span
              key={loc.googleLocationId}
              className="inline-flex items-center gap-2 rounded-md bg-zinc-900/60 px-2.5 py-1 border border-white/10"
            >
              <span className="text-zinc-300 font-medium truncate max-w-[200px] sm:max-w-xs">
                {loc.locationName || loc.googleLocationId}
              </span>
              <Button
                size="sm"
                variant="ghost"
                disabled={restoringId === loc.googleLocationId}
                onClick={() => handleRestore(loc.googleLocationId)}
                className="h-5 px-1.5 text-xs text-orange-400 hover:text-orange-300 hover:bg-orange-500/10 disabled:opacity-50"
              >
                {restoringId === loc.googleLocationId ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  t("restore")
                )}
              </Button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
