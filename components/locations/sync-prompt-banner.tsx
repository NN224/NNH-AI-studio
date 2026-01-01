"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CloudUpload, X, Loader2 } from "lucide-react";
import { syncLocationToGoogle } from "@/app/actions/locations";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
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

interface SyncPromptBannerProps {
  show: boolean;
  onClose: () => void;
  locationId: string;
}

/**
 * Sync Prompt Banner
 * 
 * Shows as a persistent banner at the bottom after user saves changes.
 * User CANNOT navigate away until they choose to sync or dismiss.
 * - Blocks browser back/forward
 * - Blocks link clicks
 * - Shows confirmation dialog if they try to leave
 */
export function SyncPromptBanner({
  show,
  onClose,
  locationId,
}: SyncPromptBannerProps) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);
  const router = useRouter();

  const { execute: executeSyncToGoogle } = useServerAction(syncLocationToGoogle, {
    showErrorToast: true,
  });

  // Block browser navigation (back/forward/refresh)
  useEffect(() => {
    if (!show) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "You have unsaved changes. Are you sure you want to leave?";
      return e.returnValue;
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [show]);

  // Block Next.js navigation
  useEffect(() => {
    if (!show) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const link = target.closest("a");
      
      if (link && link.href && !link.href.startsWith("javascript:")) {
        const url = new URL(link.href);
        // Only block internal navigation
        if (url.origin === window.location.origin) {
          e.preventDefault();
          e.stopPropagation();
          setPendingNavigation(link.href);
          setShowLeaveDialog(true);
        }
      }
    };

    // Capture phase to catch before other handlers
    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [show]);

  const handlePushToGoogle = async () => {
    setIsSyncing(true);
    try {
      const result = await executeSyncToGoogle({ locationId });
      if (result?.success) {
        toast.success("Synced to Google!", {
          description: "Changes will appear within a few minutes.",
        });
        onClose();
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDismiss = () => {
    onClose();
  };

  const handleConfirmLeave = () => {
    onClose();
    setShowLeaveDialog(false);
    if (pendingNavigation) {
      router.push(pendingNavigation);
      setPendingNavigation(null);
    }
  };

  const handleCancelLeave = () => {
    setShowLeaveDialog(false);
    setPendingNavigation(null);
  };

  return (
    <>
      {/* Leave Confirmation Dialog */}
      <AlertDialog open={showLeaveDialog} onOpenChange={setShowLeaveDialog}>
        <AlertDialogContent className="bg-zinc-900 border-zinc-800">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">
              Unsaved changes
            </AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              You have changes that haven&apos;t been pushed to Google. Do you want to push them before leaving?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel
              onClick={handleCancelLeave}
              className="bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
            >
              Stay on page
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmLeave}
              className="bg-zinc-700 text-white hover:bg-zinc-600"
            >
              Leave without pushing
            </AlertDialogAction>
            <AlertDialogAction
              onClick={async () => {
                await handlePushToGoogle();
                if (pendingNavigation) {
                  router.push(pendingNavigation);
                  setPendingNavigation(null);
                }
              }}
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
                  Push & Leave
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bottom Banner */}
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-50 p-4"
          >
            <div className="max-w-2xl mx-auto">
              <div
                className={cn(
                  "flex items-center justify-between gap-4 px-4 py-3 rounded-xl",
                  "bg-zinc-900/95 backdrop-blur-sm border border-zinc-700/50",
                  "shadow-2xl shadow-black/50"
                )}
              >
                {/* Message */}
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-500/20">
                    <CloudUpload className="h-5 w-5 text-blue-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">
                      Changes saved locally
                    </p>
                    <p className="text-xs text-zinc-400">
                      Push to Google to update your business profile
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleDismiss}
                    disabled={isSyncing}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-sm font-medium",
                      "text-zinc-400 hover:text-white hover:bg-zinc-800",
                      "transition-colors disabled:opacity-50"
                    )}
                  >
                    Dismiss
                  </button>
                  <button
                    onClick={handlePushToGoogle}
                    disabled={isSyncing}
                    className={cn(
                      "flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium",
                      "bg-blue-600 text-white hover:bg-blue-500",
                      "transition-colors disabled:opacity-50"
                    )}
                  >
                    {isSyncing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Syncing...
                      </>
                    ) : (
                      <>
                        <CloudUpload className="h-4 w-4" />
                        Push to Google
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
