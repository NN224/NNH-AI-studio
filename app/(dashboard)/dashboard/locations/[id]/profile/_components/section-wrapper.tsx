"use client";

import { CheckCircle2, AlertTriangle, Pencil, X, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// ============================================================================
// Section Wrapper - the body of one profile editor. The title, status and
// open/close live in the Profile tab's accordion and place card, not here.
// ============================================================================

interface SectionWrapperProps {
  children: React.ReactNode;
  editContent?: React.ReactNode;
  isEditing?: boolean;
  onEdit?: () => void;
  onCancel?: () => void;
  onSave?: () => Promise<void>;
  isSaving?: boolean;
  canSave?: boolean;
  disabled?: boolean;
}

export function SectionWrapper({
  children,
  editContent,
  isEditing = false,
  onEdit,
  onCancel,
  onSave,
  isSaving = false,
  canSave = true,
  disabled = false,
}: SectionWrapperProps): React.JSX.Element {
  const t = useTranslations("profile");

  const handleSaveClick = (): void => {
    if (onSave === undefined || !canSave || isSaving) return;
    void onSave();
  };

  if (isEditing) {
    return (
      <div>
        {editContent}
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
            variant="outline"
            size="sm"
            onClick={handleSaveClick}
            disabled={isSaving || !canSave}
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
    );
  }

  return (
    <div>
      {!disabled && onEdit !== undefined && (
        <div className="mb-3 flex justify-end">
          <Button
            type="button"
            variant="ghost"
            size="auto"
            onClick={onEdit}
            className="gap-1 text-muted-foreground hover:text-foreground"
          >
            <Pencil className="size-3" />
            {t("edit")}
          </Button>
        </div>
      )}
      {children}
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
