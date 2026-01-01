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
import { CloudUpload, Save, Loader2 } from "lucide-react";
import { syncLocationToGoogle } from "@/app/actions/locations";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";

interface SyncPromptDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationId: string;
  onComplete?: () => void;
}

/**
 * Sync Prompt Dialog
 * 
 * Shows after user saves changes locally.
 * Asks if they want to push changes to Google or keep them local.
 */
export function SyncPromptDialog({
  open,
  onOpenChange,
  locationId,
  onComplete,
}: SyncPromptDialogProps) {
  const [isSyncing, setIsSyncing] = useState(false);

  const { execute: executeSyncToGoogle } = useServerAction(syncLocationToGoogle, {
    showErrorToast: true,
  });

  const handlePushToGoogle = async () => {
    setIsSyncing(true);
    try {
      const result = await executeSyncToGoogle({ locationId });
      if (result?.success) {
        toast.success("Changes synced to Google!", {
          description: "Your updates will appear on Google within a few minutes.",
        });
      }
    } finally {
      setIsSyncing(false);
      onOpenChange(false);
      onComplete?.();
    }
  };

  const handleSaveLocally = () => {
    toast.success("Changes saved locally", {
      description: "Remember to push to Google when you're ready.",
    });
    onOpenChange(false);
    onComplete?.();
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="bg-zinc-900 border-zinc-800">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-white flex items-center gap-2">
            <CloudUpload className="h-5 w-5 text-blue-400" />
            Push changes to Google?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-zinc-400">
            Your changes have been saved locally. Would you like to sync them to your Google Business Profile now?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-col sm:flex-row gap-2">
          <AlertDialogCancel
            onClick={handleSaveLocally}
            disabled={isSyncing}
            className="bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700 hover:text-white"
          >
            <Save className="h-4 w-4 mr-2" />
            Save Locally
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handlePushToGoogle}
            disabled={isSyncing}
            className="bg-blue-600 text-white hover:bg-blue-500"
          >
            {isSyncing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Syncing...
              </>
            ) : (
              <>
                <CloudUpload className="h-4 w-4 mr-2" />
                Push to Google
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
