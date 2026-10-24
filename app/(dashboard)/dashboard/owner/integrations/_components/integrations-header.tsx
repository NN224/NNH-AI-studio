"use client";

import { Clock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface IntegrationsHeaderProps {
  lastChecked: Date | null;
  loading: boolean;
  onRefresh: () => void;
}

export function IntegrationsHeader({
  lastChecked,
  loading,
  onRefresh,
}: IntegrationsHeaderProps): React.ReactElement {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Integrations</h1>
        <p className="text-muted-foreground">
          Third-party service connections and status
        </p>
      </div>
      <div className="flex items-center gap-4">
        {lastChecked !== null && lastChecked !== undefined && (
          <span className="text-sm text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Last: {lastChecked.toLocaleTimeString()}
          </span>
        )}
        <Button
          onClick={() => void onRefresh()}
          variant="outline"
          disabled={loading}
        >
          <RefreshCw
            className={`h-4 w-4 me-2 ${loading ? "animate-spin" : ""}`}
          />
          {loading ? "Checking..." : "Refresh"}
        </Button>
      </div>
    </div>
  );
}
