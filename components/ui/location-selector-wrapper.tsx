"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
  label = "Select Location:",
}: LocationSelectorWrapperProps) {
  const [selectedLocationId, setSelectedLocationId] = useState<string>(locations[0]?.id || "");

  if (locations.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No locations found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Location Selector */}
      <div className="flex items-center gap-4">
        <label className="text-sm font-medium">{label}</label>
        <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
          <SelectTrigger style={{ width: triggerWidth }}>
            <SelectValue placeholder="Select a location" />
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
