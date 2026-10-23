"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DataIntegrityHeaderProps {
  loading: boolean;
  onRefresh: () => void;
}

export function DataIntegrityHeader({
  loading,
  onRefresh,
}: DataIntegrityHeaderProps): React.ReactElement {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Data Integrity</h1>
        <p className="text-muted-foreground">
          Check and fix database consistency issues
        </p>
      </div>
      <Button
        onClick={() => void onRefresh()}
        variant="outline"
        isLoading={loading}
        loadingText="Checking..."
      >
        <RefreshCw className="h-4 w-4 mr-2" />
        Run Check
      </Button>
    </div>
  );
}
