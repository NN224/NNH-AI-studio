"use client";

import { useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Plus, Loader2, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addKeyword } from "@/app/actions/keywords";
import { logError } from "@/lib/logger";

interface AddKeywordDialogProps {
  locationId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onKeywordAdded?: () => void;
}

export function AddKeywordDialog({
  locationId,
  open,
  onOpenChange,
  onKeywordAdded,
}: AddKeywordDialogProps): React.JSX.Element {
  const t = useTranslations("insights");
  const [keyword, setKeyword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = useCallback(
    async (e: React.FormEvent): Promise<void> => {
      e.preventDefault();

      const trimmed = keyword.trim();
      if (trimmed.length < 2) return;

      setIsSubmitting(true);

      try {
        const result = await addKeyword({
          locationId,
          keyword: trimmed,
        });

        if (result?.success === true && result.data !== undefined) {
          toast.success(t("add_keyword_success", { term: trimmed }));
          setKeyword("");
          onOpenChange(false);
          onKeywordAdded?.();
        } else {
          const errorMsg = result?.error ?? t("add_keyword_fail");
          toast.error(errorMsg);
        }
      } catch (error) {
        logError("[AddKeywordDialog] Failed to add keyword:", error);
        toast.error(t("add_keyword_fail"));
      } finally {
        setIsSubmitting(false);
      }
    },
    [keyword, locationId, t, onOpenChange, onKeywordAdded],
  );

  const isValid = keyword.trim().length >= 2;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Search className="h-5 w-5 text-primary" />
            {t("add_keyword")}
          </DialogTitle>
          <DialogDescription>{t("track_new_keyword_desc")}</DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit(e);
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="keyword-input">{t("add_keyword")}</Label>
            <Input
              id="keyword-input"
              type="text"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
              }}
              placeholder={t("keyword_placeholder")}
              disabled={isSubmitting}
              autoFocus
              maxLength={100}
              className="h-11"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={!isValid || isSubmitting}>
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Plus className="h-4 w-4 mr-2" />
              )}
              {t("add_keyword")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
