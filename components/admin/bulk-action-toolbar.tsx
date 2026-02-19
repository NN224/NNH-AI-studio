"use client";

import { useState } from "react";
import { Ban, Trash2, X, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { bulkSuspendUsers, bulkDeleteUsers } from "@/app/actions/admin/users";
import { ExportDialog } from "./export-dialog";

interface BulkActionToolbarProps {
  selectedUserIds: string[];
  onClearSelection: () => void;
  onComplete: () => void;
}

export function BulkActionToolbar({
  selectedUserIds,
  onClearSelection,
  onComplete,
}: BulkActionToolbarProps): React.JSX.Element | null {
  const [suspendDialogOpen, setSuspendDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [suspendDuration, setSuspendDuration] = useState("");
  const [deleteReason, setDeleteReason] = useState("");
  const [deleteData, setDeleteData] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleBulkSuspend = async (): Promise<void> => {
    if (suspendReason.trim().length < 10) {
      toast.error("Reason must be at least 10 characters");
      return;
    }

    setIsProcessing(true);
    setProgress(0);

    try {
      const result = await bulkSuspendUsers({
        userIds: selectedUserIds,
        reason: suspendReason.trim(),
        duration:
          suspendDuration !== "" ? parseInt(suspendDuration) : undefined,
      });

      setProgress(100);

      if (result.success === true && result.data !== undefined) {
        toast.success(result.data.message);
        setSuspendDialogOpen(false);
        setSuspendReason("");
        setSuspendDuration("");
        onClearSelection();
        onComplete();
      } else {
        toast.error(result.error ?? "Failed to suspend users");
      }
    } catch {
      toast.error("An error occurred while suspending users");
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  const handleBulkDelete = async (): Promise<void> => {
    if (deleteReason.trim().length < 10) {
      toast.error("Reason must be at least 10 characters");
      return;
    }

    setIsProcessing(true);
    setProgress(0);

    try {
      const result = await bulkDeleteUsers({
        userIds: selectedUserIds,
        reason: deleteReason.trim(),
        deleteData,
      });

      setProgress(100);

      if (result.success === true && result.data !== undefined) {
        toast.success(result.data.message);
        setDeleteDialogOpen(false);
        setDeleteReason("");
        setDeleteData(false);
        onClearSelection();
        onComplete();
      } else {
        toast.error(result.error ?? "Failed to delete users");
      }
    } catch {
      toast.error("An error occurred while deleting users");
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  if (selectedUserIds.length === 0) return null;

  return (
    <>
      <div className="flex items-center justify-between bg-primary text-primary-foreground px-4 py-3 rounded-lg mb-4">
        <div className="flex items-center gap-3">
          <span className="font-medium">
            {selectedUserIds.length} user{selectedUserIds.length > 1 ? "s" : ""}{" "}
            selected
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearSelection}
            className="text-primary-foreground hover:bg-primary-foreground/20"
          >
            <X className="h-4 w-4 mr-1" />
            Clear
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <ExportDialog
            selectedUserIds={selectedUserIds}
            trigger={
              <Button variant="outline" size="sm" disabled={isProcessing}>
                <Download className="h-4 w-4 mr-2" />
                Export Selected
              </Button>
            }
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSuspendDialogOpen(true)}
            disabled={isProcessing}
          >
            <Ban className="h-4 w-4 mr-2" />
            Suspend Selected
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
            disabled={isProcessing}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Selected
          </Button>
        </div>
      </div>

      {/* Suspend Dialog */}
      <AlertDialog open={suspendDialogOpen} onOpenChange={setSuspendDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Suspend Multiple Users</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to suspend <strong>{selectedUserIds.length}</strong>{" "}
              user{selectedUserIds.length > 1 ? "s" : ""}. This will prevent
              them from accessing their accounts.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="bulk-suspend-reason">
                Reason for suspension *
              </Label>
              <Textarea
                id="bulk-suspend-reason"
                placeholder="Enter the reason for suspending these users..."
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                rows={3}
                disabled={isProcessing}
              />
              <p className="text-xs text-muted-foreground">
                Minimum 10 characters
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bulk-suspend-duration">Duration (optional)</Label>
              <Input
                id="bulk-suspend-duration"
                type="number"
                placeholder="Number of days"
                value={suspendDuration}
                onChange={(e) => setSuspendDuration(e.target.value)}
                min="1"
                disabled={isProcessing}
              />
              <p className="text-xs text-muted-foreground">
                Leave empty for indefinite suspension
              </p>
            </div>

            {isProcessing && (
              <div className="space-y-2">
                <Progress value={progress} className="w-full" />
                <p className="text-sm text-center text-muted-foreground">
                  Suspending users...
                </p>
              </div>
            )}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleBulkSuspend();
              }}
              disabled={isProcessing || suspendReason.trim().length < 10}
              className="bg-yellow-600 hover:bg-yellow-700"
            >
              {isProcessing ? "Suspending..." : "Suspend Users"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Multiple Users</AlertDialogTitle>
            <AlertDialogDescription>
              You are about to delete <strong>{selectedUserIds.length}</strong>{" "}
              user{selectedUserIds.length > 1 ? "s" : ""}.{" "}
              {deleteData
                ? "All associated data will be permanently deleted."
                : "This is reversible (soft delete)."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="bulk-delete-reason">Reason for deletion *</Label>
              <Textarea
                id="bulk-delete-reason"
                placeholder="Enter detailed reason for deleting these users..."
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                className="min-h-[100px]"
                disabled={isProcessing}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="bulk-delete-data"
                checked={deleteData}
                onCheckedChange={(checked) => setDeleteData(checked === true)}
                disabled={isProcessing}
              />
              <Label
                htmlFor="bulk-delete-data"
                className="text-sm font-normal cursor-pointer"
              >
                Permanently delete all user data (cannot be undone)
              </Label>
            </div>

            {isProcessing && (
              <div className="space-y-2">
                <Progress value={progress} className="w-full" />
                <p className="text-sm text-center text-muted-foreground">
                  Deleting users...
                </p>
              </div>
            )}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleBulkDelete();
              }}
              disabled={isProcessing || deleteReason.trim().length < 10}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isProcessing ? "Deleting..." : "Delete Users"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
