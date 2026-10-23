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
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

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
  canSave?: boolean;
  disabled?: boolean;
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
  canSave = true,
  disabled = false,
  preview,
}: SectionWrapperProps): React.JSX.Element {
  const t = useTranslations("profile");
  const [isExpanded, setIsExpanded] = useState(!isComplete);
  const subtitleText = subtitle ?? "";
  const hasSubtitle = subtitleText !== "";
  const hasEditHandler = onEdit !== undefined;
  const hasPercentage = percentage !== null && percentage !== undefined;

  const handleSaveClick = (): void => {
    if (onSave === undefined || !canSave || isSaving) return;
    void onSave();
  };

  const handleEditClick = (
    event: React.MouseEvent<HTMLButtonElement>,
  ): void => {
    event.stopPropagation();
    if (!disabled && onEdit !== undefined) {
      onEdit();
    }
  };

  const getStatusBg = (): string =>
    isComplete ? "bg-success/20" : "bg-warning/20";
  const getBorderColor = (): string | undefined =>
    isEditing ? "border-primary/50" : undefined;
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
    <Card size="compact" className={cn("overflow-hidden p-0", getBorderColor())}>
      {/* Header */}
      <div
        className={cn(
          "px-4 py-3 flex items-center justify-between transition-colors",
          !isEditing && "cursor-pointer hover:bg-ui-12/5",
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
          <div className="text-start">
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
        <div className="border-t border-ui-12/5">
          {isEditing ? (
            /* Edit Mode */
            <div className="p-4">
              {editContent}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 mt-4 pt-4 border-t border-ui-12/5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onCancel}
                  disabled={isSaving}
                  className="text-muted-foreground"
                >
                  <X className="w-4 h-4 me-1" />
                  {t("cancel")}
                </Button>
                <Button
                  size="sm"
                  onClick={handleSaveClick}
                  disabled={isSaving || !canSave}
                  className="bg-primary hover:bg-primary/90"
                >
                  {isSaving ? (
                    <Loader2 className="w-4 h-4 me-1 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 me-1" />
                  )}
                  {t("save_changes")}
                </Button>
              </div>
            </div>
          ) : (
            /* View Mode */
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-muted-foreground">
                  {t("section_details", { title })}
                </span>
                {!disabled && hasEditHandler && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="auto"
                    onClick={handleEditClick}
                    className="gap-1 text-muted-foreground hover:text-foreground"
                  >
                    <Pencil className="size-3" />
                    {t("edit")}
                  </Button>
                )}
              </div>
              {children}
            </div>
          )}
        </div>
      )}
    </Card>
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
  const t = useTranslations("profile");
  const hasValue = value !== null && value !== undefined && value !== "";

  return (
    <div className="flex items-center justify-between py-2 border-b border-ui-12/5 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "text-sm",
            isComplete ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {hasValue ? value : t("not_set")}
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
