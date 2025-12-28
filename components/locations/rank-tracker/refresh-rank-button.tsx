// components/locations/rank-tracker/refresh-rank-button.tsx
"use client";

import { RefreshCw, Trash2, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { refreshKeywordRank, deleteKeyword } from "@/app/actions/rank-tracker";
import { useServerAction } from "@/hooks/use-server-action";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface RefreshRankButtonProps {
  keywordId: string;
  locationId: string;
}

export function RefreshRankButton({
  keywordId,
  locationId,
}: RefreshRankButtonProps) {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const { execute: executeRefresh, isPending: isRefreshing } = useServerAction(
    refreshKeywordRank,
    {
      successMessage: (data) =>
        `Rank updated! Position: #${data.rank ?? ">100"}`,
      showErrorToast: true,
    }
  );

  const { execute: executeDelete, isPending: isDeleting } = useServerAction(
    deleteKeyword,
    {
      successMessage: "Keyword removed successfully",
      showErrorToast: true,
      onSuccess: () => {
        setDeleteDialogOpen(false);
      },
    }
  );

  const handleRefresh = () => {
    executeRefresh({ keywordId, locationId });
  };

  const handleDelete = () => {
    executeDelete({ keywordId, locationId });
  };

  return (
    <div className="flex items-center justify-end gap-2">
      <Button
        variant="ghost"
        size="icon"
        onClick={handleRefresh}
        disabled={isRefreshing || isDeleting}
        title="Check Live Rank"
        className="h-8 w-8"
      >
        <RefreshCw
          className={cn(
            "h-4 w-4",
            isRefreshing
              ? "animate-spin text-primary"
              : "text-muted-foreground"
          )}
        />
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            disabled={isRefreshing || isDeleting}
            className="h-8 w-8"
          >
            <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={() => setDeleteDialogOpen(true)}
            className="text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950/20"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Keyword
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Keyword?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to stop tracking this keyword? This action
              cannot be undone and will also delete all ranking history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

