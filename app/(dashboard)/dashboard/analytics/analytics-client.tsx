"use client";

import { useState } from "react";
import { MapPin, Globe } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AnalyticsDashboard } from "@/components/analytics/analytics-dashboard";

interface Location {
  id: string;
  name: string;
}

interface AnalyticsClientProps {
  locations: Location[];
  initialLocationId?: string;
}

export function AnalyticsClient({ locations, initialLocationId }: AnalyticsClientProps) {
  const [selectedLocation, setSelectedLocation] = useState<string>(
    initialLocationId || locations[0]?.id || ""
  );

  if (locations.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No locations found. Please add a location first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Location Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
            <Badge variant="secondary" className="gap-1.5 px-2.5 py-1">
              <Globe className="h-3.5 w-3.5" />
              Overview
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Track your AI Agent performance and optimize its effectiveness
          </p>
        </div>

        {/* Location Selector */}
        <Select value={selectedLocation} onValueChange={setSelectedLocation}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <MapPin className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Select location" />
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

      {/* Analytics Dashboard */}
      <AnalyticsDashboard locationId={selectedLocation} />
    </div>
  );
}
