"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { createClient } from "@/lib/supabase/client";
import { deleteAccountAction } from "@/app/actions/delete-account";

interface DeleteAccountSectionProps {
  email: string;
}

export function DeleteAccountSection({
  email,
}: DeleteAccountSectionProps): React.JSX.Element {
  const t = useTranslations("settings");
  const [isOpen, setIsOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const isEmailMatch =
    email.trim().length > 0 &&
    confirmEmail.trim().toLowerCase() === email.trim().toLowerCase();

  const handleDelete = async (): Promise<void> => {
    if (!isEmailMatch || isDeleting) return;

    setIsDeleting(true);
    try {
      const result = await deleteAccountAction({
        confirmEmail: confirmEmail.trim(),
      });

      if (result && "success" in result && !result.success) {
        toast.error(result.error ?? t("delete_account_failed"));
        setIsDeleting(false);
        return;
      }

      const supabase = createClient();
      await supabase.auth.signOut();
      window.location.href = "/?account_deleted=1";
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : t("delete_account_failed");
      toast.error(message);
      setIsDeleting(false);
    }
  };

  return (
    <section
      id="delete-account"
      className="space-y-5 pt-8 border-t border-ui-12/5"
    >
      <div>
        <h2 className="text-lg font-medium text-ui-12 tracking-tight">
          {t("delete_account_title")}
        </h2>
        <p className="text-sm text-ui-6 mt-0.5">{t("delete_account_desc")}</p>
      </div>

      <Card size="compact" className="space-y-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-danger shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-medium text-danger">
              {t("delete_account_title")}
            </h3>
            <p className="text-sm text-ui-7 leading-relaxed">
              {t("delete_account_explanation")}
            </p>
          </div>
        </div>

        <div className="pt-2 flex justify-start">
          <Button variant="destructive" onClick={() => setIsOpen(true)}>
            {t("delete_account_button")}
          </Button>
        </div>
      </Card>

      <AlertDialog
        open={isOpen}
        onOpenChange={(open) => {
          if (!isDeleting) {
            setIsOpen(open);
            if (!open) {
              setConfirmEmail("");
            }
          }
        }}
      >
        <AlertDialogContent className="sm:max-w-lg">
          <AlertDialogHeader className="text-start sm:text-start">
            <AlertDialogTitle className="text-danger flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              {t("delete_account_dialog_title")}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm mt-2">
              {t("delete_account_explanation")}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2 py-3 border-y border-border my-2">
            <Label
              htmlFor="delete-account-email"
              className="text-sm font-normal"
            >
              {t("delete_account_confirm_label")}
            </Label>
            <p className="text-sm font-mono text-ui-12 bg-muted px-3 py-1.5 rounded-md select-all">
              {email}
            </p>
            <Input
              id="delete-account-email"
              type="email"
              value={confirmEmail}
              onChange={(e) => setConfirmEmail(e.target.value)}
              placeholder={email}
              disabled={isDeleting}
              autoComplete="off"
              spellCheck={false}
            />
          </div>

          <AlertDialogFooter className="flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <AlertDialogCancel disabled={isDeleting}>
              {t("delete_account_cancel")}
            </AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={!isEmailMatch || isDeleting}
              onClick={handleDelete}
            >
              {isDeleting
                ? t("delete_account_deleting")
                : t("delete_account_action_button")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
