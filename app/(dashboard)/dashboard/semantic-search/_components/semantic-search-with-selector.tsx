"use client";

import React from "react";
import { LocationSelectorWrapper } from "@/components/ui/location-selector-wrapper";
import { SemanticSearch } from "./semantic-search/semantic-search";

interface Location {
  id: string;
  name: string;
}

interface SemanticSearchWithSelectorProps {
  locations: Location[];
}

export function SemanticSearchWithSelector({
  locations,
}: SemanticSearchWithSelectorProps): React.JSX.Element {
  return (
    <LocationSelectorWrapper locations={locations} triggerWidth="400px">
      {(locationId) => (
        <SemanticSearch key={locationId} locationId={locationId} />
      )}
    </LocationSelectorWrapper>
  );
}
