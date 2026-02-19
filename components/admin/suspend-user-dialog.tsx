"use client";

import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { suspendUser } from "@/app/actions/admin/users";

interface SuspendUserDialogProps {
  user: {
    id: string;
    email: string;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SuspendUserDialog({
  user,
  open,
  onOpenChange,
}: SuspendUserDialogProps): React.JSX.Element {
  const [reason, setReason] = useState("");
  const [duration, setDuration] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleSuspend = async (): Promise<void> => {
    if (reason.length < 10) {
      toast.error("Reason must be at least 10 characters");
      return;
    }

    setLoading(true);
    try {
      const result = await suspendUser({
        userId: user.id,
        reason,
        duration: duration !== "" ? parseInt(duration) : undefined,
      });

      if (result.success === true && result.data !== undefined) {
        toast.success(result.data.message);
        onOpenChange(false);
        setReason("");
        setDuration("");
        window.location.reload();
      } else {
        toast.error(result.error ?? "Failed to suspend user");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Suspend User</AlertDialogTitle>
          <AlertDialogDescription>
            You are about to suspend <strong>{user.email}</strong>. This will
            prevent them from accessing their account.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="reason">Reason for suspension *</Label>
            <Textarea
              id="reason"
              placeholder="Enter the reason for suspending this user..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
            />
            <p className="text-xs text-muted-foreground">
              Minimum 10 characters
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="duration">Duration (optional)</Label>
            <Input
              id="duration"
              type="number"
              placeholder="Number of days"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              min="1"
            />
            <p className="text-xs text-muted-foreground">
              Leave empty for indefinite suspension
            </p>
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => void handleSuspend()}
            disabled={loading || reason.length < 10}
            className="bg-yellow-600 hover:bg-yellow-700"
          >
            {loading ? "Suspending..." : "Suspend User"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
