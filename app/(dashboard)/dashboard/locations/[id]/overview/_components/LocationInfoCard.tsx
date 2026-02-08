"use client";

import { MapPin, Phone, Globe, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import type { LocationDetail } from "@/app/data/locations";

// ============================================================================
// Main Component
// ============================================================================

interface LocationInfoCardProps {
  location: LocationDetail;
}

export function LocationInfoCard({
  location,
}: LocationInfoCardProps): React.JSX.Element {
  const t = useTranslations("overview_page");

  const address = location.address;
  const locality = address?.locality ?? "";
  const area = address?.administrativeArea ?? "";
  const addressLine = [locality, area].filter(Boolean).join(", ");
  const logoUrl = location.logoUrl ?? location.metadata?.logoUrl ?? null;
  const coverUrl = location.coverUrl ?? null;
  const mapsUri =
    (location.metadata as Record<string, unknown> | null)?.mapsUri as
      | string
      | null;

  return (
    <div className="bg-zinc-900/50 border border-white/10 rounded-2xl overflow-hidden">
      {/* Cover image or gradient */}
      <div className="h-20 lg:h-24 relative">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt=""
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-brand/20 to-zinc-900" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 to-transparent" />
        <div className="absolute bottom-2 left-3 flex items-center gap-2">
          {logoUrl ? (
            <div className="w-9 h-9 rounded-lg bg-zinc-900/80 border border-white/20 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt=""
                className="w-full h-full object-cover"
              />
            </div>
          ) : null}
          <div>
            <p className="text-white text-sm font-semibold truncate max-w-[180px]">
              {location.locationName}
            </p>
            <p className="text-zinc-400 text-xs">
              {location.primaryCategory ?? ""}
            </p>
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <div className="space-y-2 text-xs">
          {addressLine && (
            <div className="flex items-center gap-2 text-zinc-400">
              <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{addressLine}</span>
            </div>
          )}
          {location.phone && (
            <div className="flex items-center gap-2 text-zinc-400">
              <Phone className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{location.phone}</span>
            </div>
          )}
          {location.websiteUrl && (
            <div className="flex items-center gap-2 text-brand">
              <Globe className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">
                {location.websiteUrl
                  .replace(/^https?:\/\//, "")
                  .replace(/\/$/, "")}
              </span>
            </div>
          )}
        </div>

        {mapsUri && (
          <a
            href={mapsUri}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full mt-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-medium rounded-lg flex items-center justify-center gap-2 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {t("view_on_maps")}
          </a>
        )}
      </div>
    </div>
  );
}
