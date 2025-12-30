"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmbeddingManagement } from "./embedding-management";

interface Location {
  id: string;
  name: string;
}

interface EmbeddingManagementWithSelectorProps {
  locations: Location[];
}

export function EmbeddingManagementWithSelector({ locations }: EmbeddingManagementWithSelectorProps) {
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
        <label className="text-sm font-medium">Select Location:</label>
        <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
          <SelectTrigger className="w-[350px]">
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

      {/* Embedding Management for selected location */}
      {selectedLocationId && (
        <EmbeddingManagement key={selectedLocationId} locationId={selectedLocationId} />
      )}
    </div>
  );
}
