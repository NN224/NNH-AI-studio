"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, Star, MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { LocationSyncButton } from "@/components/layout/location-sync-button";
import { BetaBadge } from "@/components/layout/beta-banner";
import type { LocationBasicInfo } from "@/app/data/locations";

interface LocationHeaderProps {
  location: LocationBasicInfo;
}

export function LocationHeader({
  location,
}: LocationHeaderProps): React.JSX.Element {
  const t = useTranslations("location_layout");
  const router = useRouter();

  const initials = location.locationName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const logoUrl = location.logoUrl ?? location.metadata?.logoUrl ?? null;
  const hasLogoUrl = typeof logoUrl === "string" && logoUrl.trim() !== "";
  const averageRating = location.averageRating;
  const hasAverageRating =
    averageRating !== null && averageRating !== undefined;
  const locality = location.address?.locality ?? "";
  const hasLocality = locality.trim() !== "";

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {/* Back Button */}
      <button
        type="button"
        onClick={() => router.push("/dashboard/locations")}
        className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl bg-muted/50 backdrop-blur-md hover:bg-brand/20 border border-border hover:border-brand/30 text-foreground transition-all group shadow-lg"
      >
        <ArrowLeft className="h-5 w-5 group-hover:-translate-x-1 transition-transform" />
        <span className="text-sm font-semibold hidden sm:inline">
          {t("back_to_locations")}
        </span>
      </button>

      <div className="h-6 w-px bg-border hidden sm:block" />

      {/* Location Info */}
      <div className="flex items-center gap-3 bg-muted/50 px-3 py-1.5 rounded-2xl border border-border backdrop-blur-sm">
        {/* Logo */}
        <div className="w-9 h-9 rounded-lg overflow-hidden bg-muted flex items-center justify-center border border-border">
          {hasLogoUrl ? (
            <Image
              src={logoUrl}
              alt={location.locationName}
              width={36}
              height={36}
              className="object-cover w-full h-full"
            />
          ) : (
            <span className="text-xs font-bold text-muted-foreground">
              {initials}
            </span>
          )}
        </div>

        {/* Name & Meta */}
        <div className="hidden sm:block">
          <h1 className="text-sm font-semibold text-foreground leading-tight">
            {location.locationName}
          </h1>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {hasAverageRating && (
              <span className="flex items-center gap-1">
                <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                {parseFloat(location.averageRating ?? "0").toFixed(1)}
              </span>
            )}
            {hasLocality ? (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {locality}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="ml-auto flex items-center gap-2">
        <BetaBadge className="hidden sm:inline-flex" />
        <LocationSyncButton
          locationId={location.id}
          locationName={location.locationName}
        />
      </div>
    </div>
  );
}

// Loading skeleton for header
export function LocationHeaderSkeleton(): React.JSX.Element {
  const t = useTranslations("location_layout");
  const router = useRouter();

  return (
    <div className="flex items-center gap-4">
      <button
        onClick={() => router.push("/dashboard/locations")}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors group"
      >
        <ArrowLeft className="h-4 w-4 group-hover:text-foreground transition-colors" />
        <span className="text-sm font-medium">{t("locations")}</span>
      </button>
      <div className="h-6 w-px bg-border" />
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-muted animate-pulse" />
        <div className="h-4 w-32 bg-muted rounded animate-pulse" />
      </div>
    </div>
  );
}
