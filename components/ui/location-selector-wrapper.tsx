"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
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
}: LocationSelectorWrapperProps) {
  const t = useTranslations("common");
  const [selectedLocationId, setSelectedLocationId] = useState<string>(
    locations[0]?.id || "",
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
        <label className="text-sm font-medium">{displayLabel}</label>
        <Select
          value={selectedLocationId}
          onValueChange={setSelectedLocationId}
        >
          <SelectTrigger style={{ width: triggerWidth }}>
            <SelectValue placeholder={t("select_a_location")} />
          </SelectTrigger>
          <SelectContent>
            {locations.map((location) => (
              <SelectItem key={location.id} value={location.id}>
                {location.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Render child component with selected location */}
      {selectedLocationId && children(selectedLocationId)}
    </div>
  );
}
