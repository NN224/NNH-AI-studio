"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { triggerGlobalSync } from "@/app/actions/sync";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/**
 * Global Sync Button Component
 *
 * Triggers the global sync orchestrator which syncs all locations and reviews
 * for all Google accounts connected to the current user.
 *
 * Features:
 * - Loading state with spinner animation
 * - Toast notification on success/error
 * - Minimum loading time (2s) for better UX
 * - Tooltip with helpful description
 */
export function GlobalSyncButton() {
  const [isLoading, setIsLoading] = useState(false);

  const handleSync = async () => {
    setIsLoading(true);

    try {
      // Start the sync action
      const resultPromise = triggerGlobalSync();

      // Enforce minimum 2-second loading for better UX
      const [result] = await Promise.all([
        resultPromise,
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ]);

      if (result.success) {
        toast.success("Sync started in background", {
          description: result.message || "Your locations and reviews are being updated.",
        });
      } else {
        toast.error("Failed to start sync", {
          description: result.error || "Please try again later.",
        });
      }
    } catch (error) {
      console.error("Global sync error:", error);
      toast.error("Failed to start sync", {
        description: "An unexpected error occurred. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleSync}
            disabled={isLoading}
            className="relative h-9 w-9"
            aria-label="Sync all locations and reviews"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Sync all locations & reviews</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
