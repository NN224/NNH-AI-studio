/**
 * Bulk Actions Bar
 * Professional bulk actions for reviews, posts, and other list items
 */

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { X, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BulkAction {
  id: string;
  label: string;
  icon?: React.ReactNode;
  variant?: "default" | "destructive" | "outline";
  onClick: (selectedIds: string[]) => Promise<void> | void;
}

export interface BulkActionsBarProps {
  selectedCount: number;
  totalCount: number;
  selectedIds: string[];
  onSelectAll: () => void;
  onClearSelection: () => void;
  actions?: BulkAction[];
  className?: string;
}

export function BulkActionsBar({
  selectedCount,
  totalCount,
  selectedIds,
  onSelectAll,
  onClearSelection,
  actions = [],
  className,
}: BulkActionsBarProps) {
  const [loading, setLoading] = useState(false);

  const handleAction = async (action: BulkAction) => {
    try {
      setLoading(true);
      await action.onClick(selectedIds);
    } catch (error) {
      console.error("Bulk action failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const isAllSelected = selectedCount === totalCount && totalCount > 0;
  const isSomeSelected = selectedCount > 0 && selectedCount < totalCount;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 p-4 rounded-lg border border-white/10 bg-white/5",
        className,
      )}
    >
      {/* Left: Selection Controls */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Checkbox
            checked={isAllSelected}
            onCheckedChange={(checked) => {
              if (checked) {
                onSelectAll();
              } else {
                onClearSelection();
              }
            }}
            className={cn(
              isSomeSelected && "data-[state=checked]:bg-orange-500",
            )}
          />
          <span className="text-sm text-white">
            {selectedCount === 0 ? (
              "Select items"
            ) : (
              <>
                <span className="font-semibold">{selectedCount}</span> selected
                {totalCount > 0 && (
                  <span className="text-white/60"> of {totalCount}</span>
                )}
              </>
            )}
          </span>
        </div>

        {selectedCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearSelection}
            className="text-white/60 hover:text-white"
          >
            <X className="h-4 w-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {/* Right: Actions */}
      {selectedCount > 0 && actions.length > 0 && (
        <div className="flex items-center gap-2">
          {/* Primary Actions (first 2) */}
          {actions.slice(0, 2).map((action) => (
            <Button
              key={action.id}
              variant={action.variant || "default"}
              size="sm"
              onClick={() => handleAction(action)}
              disabled={loading}
              className="gap-2"
            >
              {action.icon}
              {action.label}
            </Button>
          ))}

          {/* More Actions Dropdown */}
          {actions.length > 2 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {actions.slice(2).map((action, index) => (
                  <div key={action.id}>
                    {index > 0 && action.variant === "destructive" && (
                      <DropdownMenuSeparator />
                    )}
                    <DropdownMenuItem
                      onClick={() => handleAction(action)}
                      className={cn(
                        action.variant === "destructive" && "text-destructive",
                      )}
                    >
                      {action.icon}
                      <span className="ml-2">{action.label}</span>
                    </DropdownMenuItem>
                  </div>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      )}
    </div>
  );
}
