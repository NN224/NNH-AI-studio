"use client";

import type { JSX } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";

interface LinkUnavailableDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LinkUnavailableDialog({
  open,
  onOpenChange,
}: LinkUnavailableDialogProps): JSX.Element {
  const t = useTranslations("reviewLink");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-ui-2 border-border">
        <DialogHeader>
          <DialogTitle className="text-ui-12">
            {t("link_unavailable")}
          </DialogTitle>
          <DialogDescription className="text-ui-7">
            {t("link_unavailable_desc")}
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end mt-4">
          <Button variant="outline" onClick={() => void onOpenChange(false)}>
            {t("close")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
