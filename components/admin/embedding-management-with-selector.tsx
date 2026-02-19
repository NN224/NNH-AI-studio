"use client";

import { LocationSelectorWrapper } from "@/components/ui/location-selector-wrapper";
import { EmbeddingManagement } from "./embedding-management";

interface Location {
  id: string;
  name: string;
}

interface EmbeddingManagementWithSelectorProps {
  locations: Location[];
}

export function EmbeddingManagementWithSelector({
  locations,
}: EmbeddingManagementWithSelectorProps): React.JSX.Element {
  return (
    <LocationSelectorWrapper locations={locations} triggerWidth="350px">
      {(locationId) => (
        <EmbeddingManagement key={locationId} locationId={locationId} />
      )}
    </LocationSelectorWrapper>
  );
}
