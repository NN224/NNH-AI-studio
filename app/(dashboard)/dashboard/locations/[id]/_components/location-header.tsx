"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, Star, MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { LocationSyncButton } from "./location-sync-button";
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
      <Button
        type="button"
        variant="outline"
        onClick={() => router.push("/dashboard/locations")}
        className="group"
      >
        <ArrowLeft className="size-5 group-hover:-translate-x-1 rtl:rotate-180 rtl:group-hover:translate-x-1 transition-transform" />
        <span className="text-sm font-semibold hidden sm:inline">
          {t("back_to_locations")}
        </span>
      </Button>

      <div className="h-6 w-px bg-border hidden sm:block" />

      {/* Location Info */}
      <div className="flex items-center gap-3 bg-muted/40 px-3 py-1.5 rounded-xl border border-border">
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
                <Star className="h-3 w-3 text-warning fill-warning-bg" />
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
      <div className="ms-auto flex items-center gap-2">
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
      <Button
        variant="ghost"
        size="auto"
        onClick={() => router.push("/dashboard/locations")}
        className="text-muted-foreground hover:text-foreground group"
      >
        <ArrowLeft className="size-4 group-hover:text-foreground transition-colors rtl:rotate-180" />
        <span className="text-sm font-medium">{t("locations")}</span>
      </Button>
      <div className="h-6 w-px bg-border" />
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-muted animate-pulse" />
        <div className="h-4 w-32 bg-muted rounded animate-pulse" />
      </div>
    </div>
  );
}
