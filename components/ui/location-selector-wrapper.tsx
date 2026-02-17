"use client";

import { useState } from "react";
import {
  Select,
  CustomSelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslations } from "next-intl";

interface Location {
  id: string;
  name: string;
}

interface LocationSelectorWrapperProps {
  locations: Location[];
  children: (locationId: string) => React.ReactNode;
  triggerWidth?: string;
  label?: string;
}

export function LocationSelectorWrapper({
  locations,
  children,
  triggerWidth = "350px",
  label,
}: LocationSelectorWrapperProps): React.ReactElement {
  const t = useTranslations("common");
  const [selectedLocationId, setSelectedLocationId] = useState<string>(
    (locations[0]?.id ?? "") !== "" ? (locations[0]?.id ?? "") : "",
  );
  const displayLabel = label ?? t("select_location");

  if (locations.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{t("no_locations_found")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Location Selector */}
      <div className="flex items-center gap-4">
        <label htmlFor="location-select" className="text-sm font-medium">
          {displayLabel}
        </label>
        <Select
          value={selectedLocationId}
          onValueChange={setSelectedLocationId}
        >
          <SelectTrigger
            id="location-select"
            className={triggerWidth === "400px" ? "w-[400px]" : "w-[350px]"}
            data-testid="location-select-trigger"
          >
            <SelectValue
              placeholder={t("select_a_location")}
              data-testid="location-select-value"
            />
          </SelectTrigger>
          <CustomSelectContent data-testid="location-select-content">
            {locations.map((location) => (
              <SelectItem
                key={location.id}
                value={location.id}
                data-testid={`location-select-item-${location.id}`}
              >
                {location.name}
              </SelectItem>
            ))}
          </CustomSelectContent>
        </Select>
      </div>

      {/* Render child component with selected location */}
      {selectedLocationId && children(selectedLocationId)}
    </div>
  );
}
