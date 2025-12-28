// app/(dashboard)/dashboard/locations/[id]/rank-tracker/refresh-rank-button.tsx
"use client";

import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { refreshKeywordRank } from "@/app/actions/rank-tracker";
import { useServerAction } from "@/hooks/use-server-action";
import { cn } from "@/lib/utils";

interface RefreshRankButtonProps {
  keywordId: string;
  locationId: string;
}

export function RefreshRankButton({
  keywordId,
  locationId,
}: RefreshRankButtonProps) {
  const { execute, isPending } = useServerAction(refreshKeywordRank, {
    successMessage: "Rank updated successfully!",
    showErrorToast: true,
  });

  const handleClick = () => {
    execute({ keywordId, locationId });
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleClick}
      disabled={isPending}
      className="gap-2"
    >
      <RefreshCw className={cn("h-4 w-4", isPending && "animate-spin")} />
      {isPending ? "Checking..." : "Refresh"}
    </Button>
  );
}

