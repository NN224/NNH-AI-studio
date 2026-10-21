"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { AlertCircle } from "lucide-react";
import {
  getLocationClaimConflictsAction,
  type LocationClaimConflictRecord,
} from "@/app/actions/location-claim-conflicts";
import { cn } from "@/lib/utils";

export interface LocationClaimConflictsNoticeProps {
  className?: string;
}

export function LocationClaimConflictsNotice({
  className,
}: LocationClaimConflictsNoticeProps): React.JSX.Element | null {
  const t = useTranslations("location_conflicts");
  const [conflicts, setConflicts] = useState<LocationClaimConflictRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConflicts = useCallback(async () => {
    try {
      const res = await getLocationClaimConflictsAction({});
      if (res?.success && res.data?.conflicts) {
        setConflicts(res.data.conflicts);
      }
    } catch {
      // Ignore background fetch errors
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchConflicts();
  }, [fetchConflicts]);

  if (loading || conflicts.length === 0) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col gap-3 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-zinc-300",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/15 text-amber-400">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0 space-y-1.5">
          <h4 className="text-sm font-semibold text-amber-200">
            {t("title")}
          </h4>
          <p className="text-xs text-zinc-300 leading-relaxed">
            {t("body")}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1.5">
            {conflicts.map((conflict) => (
              <span
                key={conflict.googleLocationId}
                className="inline-flex items-center rounded-md border border-white/10 bg-zinc-900/80 px-2.5 py-1 text-xs font-medium text-zinc-200 truncate max-w-[240px]"
              >
                {conflict.locationName || t("unnamed")}
              </span>
            ))}
          </div>
          <div className="pt-1">
            <a
              href="mailto:support@nnh.ai?subject=Google Business Profile Issue"
              className="inline-flex items-center text-xs font-medium text-amber-400 hover:text-amber-300 underline underline-offset-4"
            >
              {t("contact")}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
