"use client";

/**
 * CompactProfileHealth — Collapsed when complete, expandable when not
 *
 * When 100%: Single line with progress bar (expand control hidden)
 * When incomplete: Shows missing items as actionable links with expand/collapse
 */

import { useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, Circle, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import Link from "next/link";
import {
  calculateProfileScore,
  type ProfileImprovement,
} from "@/lib/profile/score-calculator";
import type { LocationDetail } from "@/app/data/locations";

interface CompactProfileHealthProps {
  location: LocationDetail;
}

const ITEM_KEY_MAP: Record<string, string> = {
  "add-category": "add_category",
  "add-additional-categories": "add_additional_categories",
  "add-phone": "add_phone",
  "add-website": "add_website",
  "add-address": "add_address",
  "add-service-area": "add_service_area",
  "add-description": "add_description",
  "expand-description": "expand_description",
  "add-logo": "add_logo",
  "add-cover": "add_cover",
  "connect-socials": "add_social",
  "add-hours": "add_hours",
};

function getMissingItemHref(
  locationId: string,
  itemId: string,
  field?: string,
): string {
  const id = itemId.toLowerCase();
  const f = (field ?? "").toLowerCase();

  // logo/cover/photos -> /dashboard/locations/{id}/media
  if (
    id.includes("logo") ||
    id.includes("cover") ||
    id.includes("photo") ||
    id.includes("media") ||
    f.includes("logo") ||
    f.includes("cover") ||
    f.includes("photo") ||
    f.includes("media")
  ) {
    return `/dashboard/locations/${locationId}/media`;
  }

  // attributes/social -> /dashboard/locations/{id}/attributes
  if (
    id.includes("social") ||
    id.includes("attribute") ||
    f.includes("social") ||
    f.includes("attribute")
  ) {
    return `/dashboard/locations/${locationId}/attributes`;
  }

  // phone/website/description/hours/categories/address/service-area -> /profile
  return `/dashboard/locations/${locationId}/profile`;
}

function getImprovementLabel(
  item: ProfileImprovement,
  t: (key: string) => string,
): string {
  const key = ITEM_KEY_MAP[item.id];
  if (key) {
    try {
      return t(key);
    } catch {
      return item.title;
    }
  }
  return item.title;
}

export function CompactProfileHealth({
  location,
}: CompactProfileHealthProps): React.JSX.Element {
  const t = useTranslations("profile_health");
  const [expanded, setExpanded] = useState(false);

  const profileScore = useMemo(() => {
    return calculateProfileScore({
      locationName: location.locationName,
      primaryCategory: location.primaryCategory ?? null,
      additionalCategories: location.additionalCategories ?? null,
      phone: location.phone ?? null,
      websiteUrl: location.websiteUrl ?? null,
      description: location.description ?? null,
      address: location.address ?? null,
      latitude: location.latitude ?? null,
      longitude: location.longitude ?? null,
      serviceArea: location.serviceArea ?? null,
      socialProfiles: location.socialProfiles ?? null,
      metadata: {
        ...location.metadata,
        logoUrl: location.logoUrl ?? location.metadata?.logoUrl ?? null,
        coverUrl: location.coverUrl ?? location.metadata?.coverUrl ?? null,
        mapsUri: location.metadata?.mapsUri ?? null,
      },
    });
  }, [location]);

  const score = profileScore.percentage;
  const improvements = profileScore.improvements;
  const allComplete = score === 100 || improvements.length === 0;

  const barColor =
    score >= 90
      ? "bg-emerald-500"
      : score >= 70
        ? "bg-amber-500"
        : "bg-red-500";

  const textColor =
    score >= 90
      ? "text-emerald-400"
      : score >= 70
        ? "text-amber-400"
        : "text-red-400";

  // ALL COMPLETE → Single line with progress bar, expand control hidden
  if (allComplete) {
    return (
      <div className="flex items-center gap-3 px-4 py-3 border border-orange-500 bg-zinc-900/50 rounded-xl">
        <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
        <span className="text-sm text-zinc-400">{t("title")}</span>
        <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 rounded-full w-full" />
        </div>
        <span className="text-xs font-mono font-semibold text-emerald-400">
          100%
        </span>
        <span className="text-xs text-zinc-600">
          {profileScore.stats.completedFields}/{profileScore.stats.totalFields}{" "}
          ✓
        </span>
      </div>
    );
  }

  // INCOMPLETE → Expandable with links for each missing item
  return (
    <div className="border border-orange-500 bg-zinc-900/50 rounded-xl overflow-hidden">
      {/* Compact header - always visible */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-zinc-800/30 transition-colors"
        aria-expanded={expanded}
      >
        <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
        <span className="text-sm text-zinc-300">{t("title")}</span>
        <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-700",
              barColor,
            )}
            style={{ width: `${score}%` }}
          />
        </div>
        <span className={cn("text-xs font-mono font-semibold", textColor)}>
          {score}%
        </span>
        <span className="text-xs text-zinc-600">
          {profileScore.stats.completedFields}/{profileScore.stats.totalFields}
        </span>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-zinc-500 transition-transform",
            expanded && "rotate-180",
          )}
        />
      </button>

      {/* Expandable checklist with actionable links */}
      {expanded && (
        <div className="px-4 pb-3 space-y-1 border-t border-white/5 pt-2">
          {improvements.map((item) => {
            const href = getMissingItemHref(location.id, item.id, item.field);
            const label = getImprovementLabel(item, t);

            return (
              <Link
                key={item.id}
                href={href}
                className="flex items-center gap-2.5 py-1.5 px-2 rounded-lg hover:bg-zinc-800/50 transition-colors group"
              >
                {item.priority === "high" ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-zinc-600 flex-shrink-0" />
                )}
                <span
                  className={cn(
                    "text-xs transition-colors group-hover:text-white",
                    item.priority === "high" ? "text-red-300" : "text-zinc-400",
                  )}
                >
                  {label}
                </span>
                {item.priority === "high" && (
                  <span className="ms-auto text-[10px] text-red-500/70 font-medium uppercase">
                    {t("important")}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
