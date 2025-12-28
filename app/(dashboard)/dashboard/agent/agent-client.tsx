// app/(dashboard)/dashboard/agent/agent-client.tsx
"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AgentInterface } from "@/components/agent/agent-interface";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bot } from "lucide-react";

interface Location {
  id: string;
  locationName: string;
}

interface AgentPageClientProps {
  locations: Location[];
  primaryLocationId?: string;
}

export function AgentPageClient({
  locations,
  primaryLocationId,
}: AgentPageClientProps) {
  const [selectedLocationId, setSelectedLocationId] = useState<string | undefined>(
    primaryLocationId
  );

  // If no locations, show empty state
  if (locations.length === 0) {
    return (
      <div className="container mx-auto p-6">
        <div className="max-w-4xl mx-auto">
          <div className="mb-6">
            <h1 className="text-3xl font-bold mb-2">AI Manager</h1>
            <p className="text-muted-foreground">
              Your AI-powered business assistant
            </p>
          </div>

          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <div className="rounded-full bg-primary/10 p-4 mb-4 inline-block">
                  <Bot className="h-8 w-8 text-primary" />
                </div>
                <h2 className="text-xl font-semibold mb-2">
                  No Locations Found
                </h2>
                <p className="text-muted-foreground mb-4">
                  You need to add at least one location to use the AI Manager.
                </p>
                <a
                  href="/dashboard/locations"
                  className="text-primary hover:underline"
                >
                  Go to Locations →
                </a>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">AI Manager</h1>
            <p className="text-muted-foreground">
              Your AI-powered business assistant for managing reviews and insights
            </p>
          </div>

          {/* Location Selector (if multiple locations) */}
          {locations.length > 1 && (
            <div className="flex items-center gap-2">
              <label htmlFor="location-select" className="text-sm text-muted-foreground">
                Location:
              </label>
              <Select
                value={selectedLocationId || ""}
                onValueChange={(value) => setSelectedLocationId(value)}
              >
                <SelectTrigger id="location-select" className="w-[200px]">
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.locationName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {/* Chat Interface */}
        <Card className="h-[calc(100vh-12rem)]">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              AI Business Manager
              {selectedLocationId && locations.length === 1 && (
                <span className="text-sm font-normal text-muted-foreground ml-2">
                  • {locations[0].locationName}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 h-[calc(100%-4rem)]">
            <AgentInterface
              locationId={selectedLocationId}
              className="h-full"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

