"use client";

import { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  Pencil,
  X,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// ============================================================================
// Section Wrapper - Shared component for all profile sections
// ============================================================================

interface SectionWrapperProps {
  title: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  isComplete: boolean;
  percentage?: number;
  children: React.ReactNode;
  editContent?: React.ReactNode;
  isEditing?: boolean;
  onEdit?: () => void;
  onCancel?: () => void;
  onSave?: () => Promise<void>;
  isSaving?: boolean;
  preview?: React.ReactNode;
}

export function SectionWrapper({
  title,
  subtitle,
  icon: Icon,
  isComplete,
  percentage,
  children,
  editContent,
  isEditing = false,
  onEdit,
  onCancel,
  onSave,
  isSaving = false,
  preview,
}: SectionWrapperProps): React.JSX.Element {
  const [isExpanded, setIsExpanded] = useState(!isComplete);
  const subtitleText = subtitle ?? "";
  const hasSubtitle = subtitleText !== "";
  const hasEditHandler = onEdit !== undefined;
  const hasPercentage = percentage !== null && percentage !== undefined;

  const handleSaveClick = (): void => {
    if (onSave === undefined) return;
    void onSave();
  };

  const handleEditClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ): void => {
    event.stopPropagation();
    if (onEdit !== undefined) {
      onEdit();
    }
  };

  const getStatusBg = (): string =>
    isComplete ? "bg-success/20" : "bg-warning/20";
  const getBorderColor = (): string =>
    isComplete ? "border-orange-500" : "border-orange-500";
  const getPercentageColor = (): string => {
    if (percentage === null || percentage === undefined) {
      return "text-muted-foreground";
    }
    if (percentage >= 90) return "text-success";
    if (percentage >= 70) return "text-primary";
    if (percentage >= 50) return "text-warning";
    return "text-destructive";
  };

  return (
    <div
      className={cn(
        "bg-card/50 border rounded-xl overflow-hidden transition-all",
        getBorderColor(),
      )}
    >
      {/* Header */}
      <div
        className={cn(
          "px-4 py-3 flex items-center justify-between transition-colors",
          !isEditing && "cursor-pointer hover:bg-card/80",
        )}
        onClick={() => !isEditing && setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center",
              getStatusBg(),
            )}
          >
            {isComplete ? (
              <CheckCircle2 className="w-4 h-4 text-success" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-warning" />
            )}
          </div>
          <div className="text-left">
            <div className="flex items-center gap-2">
              <Icon className="w-4 h-4 text-muted-foreground" />
              <p className="text-foreground text-sm font-medium">{title}</p>
            </div>
            {hasSubtitle && (
              <p
                className={cn(
                  "text-xs",
                  isComplete ? "text-muted-foreground" : "text-warning",
                )}
              >
                {subtitleText}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {preview}
          {hasPercentage && (
            <span className={cn("text-xs font-medium", getPercentageColor())}>
              {percentage}%
            </span>
          )}
          {!isEditing && (
            <ChevronDown
              className={cn(
                "w-4 h-4 text-muted-foreground transition-transform",
                isExpanded && "rotate-180",
              )}
            />
          )}
        </div>
      </div>

      {/* Content */}
      {isExpanded && (
        <div className="border-t border-white/5">
          {isEditing ? (
            /* Edit Mode */
            <div className="p-4">
              {editContent}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 mt-4 pt-4 border-t border-white/5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onCancel}
                  disabled={isSaving}
                  className="text-muted-foreground"
                >
                  <X className="w-4 h-4 mr-1" />
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleSaveClick}
                  disabled={isSaving}
                  className="bg-primary hover:bg-primary/90"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 mr-1" />
                  )}
                  Save Changes
                </Button>
              </div>
            </div>
          ) : (
            /* View Mode */
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-muted-foreground">
                  {title} details
                </span>
                {hasEditHandler && (
                  <button
                    onClick={handleEditClick}
                    className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-medium"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit
                  </button>
                )}
              </div>
              {children}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Info Row - Display a single piece of info
// ============================================================================

interface InfoRowProps {
  label: string;
  value: React.ReactNode;
  isComplete?: boolean;
}

export function InfoRow({
  label,
  value,
  isComplete = true,
}: InfoRowProps): React.JSX.Element {
  const hasValue = value !== null && value !== undefined && value !== "";

  return (
    <div className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "text-sm",
            isComplete ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {hasValue ? value : "Not set"}
        </span>
        {isComplete ? (
          <CheckCircle2 className="w-4 h-4 text-success" />
        ) : (
          <AlertTriangle className="w-4 h-4 text-warning" />
        )}
      </div>
    </div>
  );
}
