"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { triggerGlobalSync } from "@/app/actions/sync";
import { useServerAction } from "@/hooks/use-server-action";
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
 * - Loading state with spinner animation (via useServerAction hook)
 * - Automatic toast notifications on success/error
 * - Minimum loading time (2s) for better UX
 * - Tooltip with helpful description
 */
export function GlobalSyncButton() {
  // ✅ NEW: Use Safe Action hook (handles loading state, errors, toasts automatically)
  const { execute, isPending } = useServerAction(triggerGlobalSync, {
    successMessage: "Sync started in background! Your data will be updated shortly.",
    errorMessage: "Failed to start sync. Please try again.",
  });

  const handleSync = async () => {
    // Enforce minimum 2-second loading for better UX
    const syncPromise = execute({});
    const delayPromise = new Promise((resolve) => setTimeout(resolve, 2000));

    await Promise.all([syncPromise, delayPromise]);
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleSync}
            disabled={isPending}
            className="relative h-9 w-9"
            aria-label="Sync all locations and reviews"
          >
            <RefreshCw
              className={`h-4 w-4 ${isPending ? "animate-spin" : ""}`}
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
