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
import { reactivateUser } from "@/app/actions/admin/users";

interface ReactivateUserDialogProps {
  user: {
    id: string;
    email: string | null;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ReactivateUserDialog({
  user,
  open,
  onOpenChange,
}: ReactivateUserDialogProps): React.JSX.Element {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleReactivate = async (): Promise<void> => {
    setIsLoading(true);
    try {
      const result = await reactivateUser({ userId: user.id });

      if (result.success === true) {
        toast.success("User account reactivated successfully");
        onOpenChange(false);
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to reactivate user");
      }
    } catch {
      toast.error("An error occurred while reactivating user");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reactivate User Account</AlertDialogTitle>
          <AlertDialogDescription>
            This will restore access for <strong>{user.email}</strong> and
            remove any suspension.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              void handleReactivate();
            }}
            disabled={isLoading}
          >
            {isLoading ? "Reactivating..." : "Reactivate User"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
