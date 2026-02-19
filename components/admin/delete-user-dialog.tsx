"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { deleteUser } from "@/app/actions/admin/users";

interface DeleteUserDialogProps {
  user: {
    id: string;
    email: string | null;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteUserDialog({
  user,
  open,
  onOpenChange,
}: DeleteUserDialogProps): React.JSX.Element {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [deleteData, setDeleteData] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async (): Promise<void> => {
    if (reason.trim().length < 10) {
      toast.error("Reason must be at least 10 characters");
      return;
    }

    setIsLoading(true);
    try {
      const result = await deleteUser({
        userId: user.id,
        reason: reason.trim(),
        deleteData,
      });

      if (result.success === true) {
        toast.success(
          deleteData
            ? "User permanently deleted"
            : "User soft deleted successfully",
        );
        setReason("");
        setDeleteData(false);
        onOpenChange(false);
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to delete user");
      }
    } catch {
      toast.error("An error occurred while deleting user");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete User Account</AlertDialogTitle>
          <AlertDialogDescription>
            This will delete the account for <strong>{user.email}</strong>.
            {deleteData
              ? " All associated data will be permanently deleted."
              : " This is reversible (soft delete)."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="delete-reason">Reason for Deletion *</Label>
            <Textarea
              id="delete-reason"
              placeholder="Enter detailed reason for deleting this user (minimum 10 characters)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-[100px]"
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="delete-data"
              checked={deleteData}
              onCheckedChange={(checked) => setDeleteData(checked === true)}
            />
            <Label
              htmlFor="delete-data"
              className="text-sm font-normal cursor-pointer"
            >
              Permanently delete all user data (cannot be undone)
            </Label>
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              void handleDelete();
            }}
            disabled={isLoading || reason.trim().length < 10}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isLoading ? "Deleting..." : "Delete User"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
