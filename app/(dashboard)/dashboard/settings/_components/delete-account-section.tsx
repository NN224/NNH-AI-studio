"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogTrigger,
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

  const getTranslation = (key: string, fallback: string): string => {
    try {
      const val = t(key);
      return val && val !== `settings.${key}` && val !== key ? val : fallback;
    } catch {
      return fallback;
    }
  };

  const explanation = getTranslation(
    "delete_account_explanation",
    "This permanently deletes your account, your locations' data in NNH, AI drafts and settings. Your Google Business Profile itself is not affected. Any paid subscription is cancelled immediately and is not refunded.",
  );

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
        toast.error(
          result.error ??
            getTranslation("delete_account_failed", "Failed to delete account"),
        );
        setIsDeleting(false);
        return;
      }

      const supabase = createClient();
      await supabase.auth.signOut();
      window.location.href = "/?account_deleted=1";
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : getTranslation(
              "delete_account_failed",
              "Failed to delete account",
            );
      toast.error(message);
      setIsDeleting(false);
    }
  };

  return (
    <section
      id="delete-account"
      className="space-y-5 pt-8 border-t border-white/5"
    >
      <div>
        <h2 className="text-lg font-medium text-white tracking-tight">
          {getTranslation("delete_account_title", "Delete account")}
        </h2>
        <p className="text-sm text-zinc-500 mt-0.5">
          {getTranslation(
            "delete_account_desc",
            "Permanently delete your account and all associated data.",
          )}
        </p>
      </div>

      <div className="rounded-xl border border-red-500/20 bg-red-950/10 p-6 space-y-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-medium text-red-200">
              {getTranslation("delete_account_title", "Delete account")}
            </h3>
            <p className="text-sm text-zinc-400 leading-relaxed">
              {explanation}
            </p>
          </div>
        </div>

        <div className="pt-2 flex justify-start">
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
            <AlertDialogTrigger asChild>
              <Button
                variant="destructive"
                className="bg-red-600 hover:bg-red-700 text-white font-medium text-sm"
              >
                {getTranslation("delete_account_button", "Delete account")}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100 sm:max-w-lg">
              <AlertDialogHeader className="text-start sm:text-start">
                <AlertDialogTitle className="text-red-400 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  {getTranslation(
                    "delete_account_dialog_title",
                    "Delete account",
                  )}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-zinc-400 text-sm mt-2">
                  {explanation}
                </AlertDialogDescription>
              </AlertDialogHeader>

              <div className="space-y-2 py-3 border-y border-zinc-800/80 my-2">
                <p className="text-sm text-zinc-300">
                  {getTranslation(
                    "delete_account_confirm_label",
                    "To confirm deletion, please enter your email address:",
                  )}
                </p>
                <p className="text-sm font-mono text-white bg-zinc-950 px-3 py-1.5 rounded border border-zinc-800 select-all">
                  {email}
                </p>
                <Input
                  type="email"
                  value={confirmEmail}
                  onChange={(e) => setConfirmEmail(e.target.value)}
                  placeholder={email}
                  disabled={isDeleting}
                  className="bg-zinc-950 border-zinc-700 text-white placeholder:text-zinc-600 focus-visible:ring-red-500"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>

              <AlertDialogFooter className="flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <AlertDialogCancel
                  disabled={isDeleting}
                  className="bg-zinc-800 border-zinc-700 text-zinc-200 hover:bg-zinc-700 hover:text-white"
                >
                  {getTranslation("delete_account_cancel", "Cancel")}
                </AlertDialogCancel>
                <Button
                  variant="destructive"
                  disabled={!isEmailMatch || isDeleting}
                  onClick={handleDelete}
                  className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
                >
                  {isDeleting
                    ? getTranslation("delete_account_deleting", "Deleting...")
                    : getTranslation(
                        "delete_account_action_button",
                        "Delete my account",
                      )}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </section>
  );
}
