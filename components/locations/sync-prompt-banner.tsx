"use client";

import type React from "react";
import { useState } from "react";
import { CloudUpload, Loader2 } from "lucide-react";
import { syncLocationToGoogle } from "@/app/actions/locations";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface SyncPromptBannerProps {
  show: boolean;
  onClose: () => void;
  locationId: string;
}

/**
 * Sync Prompt Banner
 *
 * Shows as a non-intrusive banner at the bottom after user saves changes.
 * User can continue working freely - banner is just a reminder.
 */
export function SyncPromptBanner({
  show,
  onClose,
  locationId,
}: SyncPromptBannerProps): React.JSX.Element {
  const [isSyncing, setIsSyncing] = useState(false);

  const { execute: executeSyncToGoogle } = useServerAction(
    syncLocationToGoogle,
    {
      showErrorToast: true,
    },
  );

  const handlePushToGoogle = async (): Promise<void> => {
    setIsSyncing(true);
    try {
      const result = await executeSyncToGoogle({ locationId });
      if (result?.success) {
        toast.success("Synced to Google!", {
          description: "Changes will appear within a few minutes.",
        });
        const socialSyncError = (
          result.data as { socialSyncError?: string } | undefined
        )?.socialSyncError;
        if (socialSyncError !== undefined) {
          toast.warning("Social links were not updated on Google", {
            description: socialSyncError,
          });
        }
        onClose();
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDismiss = (): void => {
    onClose();
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="fixed bottom-0 left-0 right-0 z-50 p-4 pointer-events-none"
        >
          <div className="max-w-2xl mx-auto pointer-events-auto">
            <div
              className={cn(
                "flex items-center justify-between gap-4 px-4 py-3 rounded-xl",
                "bg-zinc-900/95 backdrop-blur-sm border border-orange-500",
                "shadow-2xl shadow-black/50",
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
                  onClick={() => void handleDismiss()}
                  disabled={isSyncing}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-sm font-medium",
                    "text-zinc-400 hover:text-white hover:bg-zinc-800",
                    "transition-colors disabled:opacity-50",
                  )}
                >
                  Later
                </button>
                <button
                  onClick={() => void handlePushToGoogle()}
                  disabled={isSyncing}
                  className={cn(
                    "flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-medium",
                    "bg-blue-600 text-white hover:bg-blue-500",
                    "transition-colors disabled:opacity-50",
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
  );
}
