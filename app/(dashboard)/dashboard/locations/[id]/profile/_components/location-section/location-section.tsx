"use client";

import type React from "react";
import { useMemo } from "react";
import { AlertCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { getServiceAreaPlaces } from "@/lib/profile/service-area";
import type {
  ProfileData,
  ServiceAreaPlace,
} from "../../hooks/use-profile-data";
import { SectionWrapper, InfoRow } from "../section-wrapper";
import { suggestedAreas } from "./suggested-areas";
import { formatAddress, getRegionFlag } from "./location-helpers";
import { useLocationSection } from "./use-location-section";
import { AddressInfoBox } from "./address-info-box";
import { ServiceAreaEditor } from "./service-area-editor";

interface LocationSectionProps {
  data: ProfileData;
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>;
  isUpdating: boolean;
  /** Opens straight in edit mode (used when a place-card part is clicked). */
  startEditing?: boolean;
  disabled?: boolean;
}

export function LocationSection({
  data,
  onUpdate,
  isUpdating,
  disabled,
  startEditing = false,
}: LocationSectionProps): React.JSX.Element {
  const t = useTranslations("profile");
  const existingPlaces = useMemo(
    (): ServiceAreaPlace[] => getServiceAreaPlaces(data.serviceArea),
    [data.serviceArea],
  );
  const {
    isEditing,
    setIsEditing,
    searchQuery,
    isSearching,
    searchResults,
    selectedPlaces,
    handleSearchChange,
    handleAddPlace,
    handleRemovePlace,
    handleSave,
    handleCancel,
  } = useLocationSection(data, existingPlaces, onUpdate, startEditing);

  const formattedAddress = formatAddress(data.address);
  const hasAddress = formattedAddress !== "";
  const latitude = data.latitude ?? "";
  const longitude = data.longitude ?? "";
  const hasCoordinates = latitude !== "" && longitude !== "";
  const serviceAreaNames = existingPlaces
    .map((place) => place.placeName ?? "")
    .filter((name) => name !== "");
  const serviceAreaDesc =
    serviceAreaNames.length > 0
      ? serviceAreaNames.join(", ")
      : data.serviceArea?.businessType === "CUSTOMER_LOCATION_ONLY"
        ? t("service_area_business_visits")
        : data.serviceArea?.businessType === "CUSTOMER_AND_BUSINESS_LOCATION"
          ? t("serves_at_business_customer")
          : "";
  const hasServiceArea =
    data.serviceArea !== null && data.serviceArea !== undefined;
  const hasSearchQuery = searchQuery.trim() !== "";
  const addressRegionCode = data.address?.regionCode ?? "";
  const hasRegionCode = addressRegionCode !== "";

  // Filter out already selected from suggestions
  const availableSuggestions = suggestedAreas.filter(
    (area) => !selectedPlaces.some((p) => p.placeId === area.placeId),
  );

  return (
    <SectionWrapper
      isEditing={isEditing}
      disabled={disabled}
      onEdit={() => setIsEditing(true)}
      onCancel={handleCancel}
      onSave={handleSave}
      isSaving={isUpdating}
      editContent={
        <div className="space-y-4">
          {/* Address Info (Read-Only) */}
          {hasAddress && (
            <AddressInfoBox
              formattedAddress={formattedAddress}
              latitude={latitude}
              longitude={longitude}
              hasCoordinates={hasCoordinates}
            />
          )}

          {/* Service Area Editor */}
          <ServiceAreaEditor
            searchQuery={searchQuery}
            isSearching={isSearching}
            hasSearchQuery={hasSearchQuery}
            searchResults={searchResults}
            availableSuggestions={availableSuggestions}
            selectedPlaces={selectedPlaces}
            onSearchChange={handleSearchChange}
            onAddPlace={handleAddPlace}
            onRemovePlace={handleRemovePlace}
          />
        </div>
      }
    >
      {/* View Mode Content */}
      {hasAddress ? (
        <div className="space-y-3">
          {/* Info Rows */}
          <InfoRow
            label={t("address_managed_on_google")}
            value={formattedAddress}
            isComplete={hasAddress}
          />

          {hasRegionCode && (
            <InfoRow
              label={t("region")}
              value={
                <span className="flex items-center gap-2">
                  <span className="text-base">
                    {getRegionFlag(addressRegionCode)}
                  </span>
                  {addressRegionCode}
                </span>
              }
              isComplete
            />
          )}

          {hasCoordinates && (
            <InfoRow
              label={t("coordinates")}
              value={`${parseFloat(latitude).toFixed(6)}, ${parseFloat(longitude).toFixed(6)}`}
              isComplete
            />
          )}

          <InfoRow
            label={t("service_area")}
            value={
              serviceAreaDesc !== "" ? serviceAreaDesc : t("not_configured")
            }
            isComplete={hasServiceArea || hasAddress}
          />
        </div>
      ) : (
        /* Empty State */
        <div className="flex items-center gap-4 py-4">
          <AlertCircle className="h-5 w-5 text-warning shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-foreground font-medium">
              {t("no_address_configured")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("address_synced_from_google")}
            </p>
          </div>
        </div>
      )}
    </SectionWrapper>
  );
}
