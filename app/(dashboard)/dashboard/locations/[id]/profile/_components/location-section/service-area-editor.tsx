"use client";

import type React from "react";
import { MapPin, Plus, Search, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslations } from "next-intl";
import type { ServiceAreaPlace } from "../../hooks/use-profile-data";
import type { PlaceSuggestion } from "./suggested-areas";

interface ServiceAreaEditorProps {
  searchQuery: string;
  isSearching: boolean;
  hasSearchQuery: boolean;
  searchResults: PlaceSuggestion[];
  availableSuggestions: PlaceSuggestion[];
  selectedPlaces: ServiceAreaPlace[];
  onSearchChange: (value: string) => void;
  onAddPlace: (place: PlaceSuggestion) => void;
  onRemovePlace: (placeId: string) => void;
}

export function ServiceAreaEditor({
  searchQuery,
  isSearching,
  hasSearchQuery,
  searchResults,
  availableSuggestions,
  selectedPlaces,
  onSearchChange,
  onAddPlace,
  onRemovePlace,
}: ServiceAreaEditorProps): React.JSX.Element {
  const t = useTranslations("profile");
  const tSettings = useTranslations("settings");

  return (
    <div className="space-y-3">
      <Label htmlFor="service-area-search" className="text-xs">
        {t("service_areas")}
      </Label>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ui-6" />
        <Input
          id="service-area-search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t("search_area")}
          className="ps-10"
        />
        {isSearching && (
          <Loader2 className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ui-6 animate-spin" />
        )}
      </div>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <div className="space-y-1">
          {searchResults.map((result) => (
            <Button
              key={result.placeId}
              variant="ghost"
              size="auto"
              onClick={() => {
                onAddPlace(result);
              }}
              className="w-full justify-start whitespace-normal text-start font-normal items-center gap-2 p-2"
            >
              <Plus className="size-3.5 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-ui-12 truncate">
                  {result.placeName}
                </p>
                <p className="text-2xs text-ui-6 truncate">
                  {result.description}
                </p>
              </div>
            </Button>
          ))}
        </div>
      )}

      {/* Suggested Areas */}
      {!hasSearchQuery && availableSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {availableSuggestions.slice(0, 4).map((area) => (
            <Button
              key={area.placeId}
              variant="outline"
              size="xs"
              onClick={() => {
                onAddPlace(area);
              }}
            >
              <Plus className="size-3" />
              {area.placeName}
            </Button>
          ))}
        </div>
      )}

      {/* Selected Areas */}
      {selectedPlaces.length > 0 ? (
        <div className="space-y-1.5">
          {selectedPlaces.map((place) => {
            const placeId = place.placeId ?? "";
            const placeKey = placeId !== "" ? placeId : place.placeName;
            const canRemove = placeId !== "";

            return (
              <Card
                key={placeKey}
                size="compact"
                className="flex-row items-center justify-between p-2"
              >
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs text-ui-12">{place.placeName}</span>
                </div>
                {canRemove && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onRemovePlace(placeId)}
                    aria-label={tSettings("remove")}
                  >
                    <X className="size-3.5" />
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={MapPin}
          title={t("no_service_areas_selected")}
          bordered
          className="py-6"
        />
      )}
    </div>
  );
}
