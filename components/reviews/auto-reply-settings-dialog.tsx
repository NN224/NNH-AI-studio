"use client";

import { useState, useEffect, useCallback, type JSX } from "react";
import {
  Zap,
  Loader2,
  ShieldCheck,
  Star,
  Info,
  MessageSquarePlus,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  updateAutoReplyPreferences,
  getAutoReplyPreferences,
  getUnrepliedReviewsForAutoReply,
} from "@/app/actions/auto-reply";
import { triggerBatchReplyAction } from "@/app/actions/reviews";
import { logError } from "@/lib/logger";

// ============================================================================
// Types
// ============================================================================

type AutoReplyScope = "all" | "positive_only" | "negative_only";

interface AutoReplySettingsDialogProps {
  locationId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSettingsChange?: (enabled: boolean) => void;
}

// ============================================================================
// Hook for Auto-Reply State
// ============================================================================

export function useAutoReplyState(locationId: string): {
  enabled: boolean;
  scope: AutoReplyScope;
  isLoading: boolean;
  isSaving: boolean;
  toggleEnabled: (newEnabled: boolean) => Promise<boolean>;
  changeScope: (newScope: AutoReplyScope) => Promise<boolean>;
} {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [scope, setScope] = useState<AutoReplyScope>("positive_only");

  // Load current settings
  useEffect(() => {
    const load = async (): Promise<void> => {
      setIsLoading(true);
      try {
        const result = await getAutoReplyPreferences({ locationId });
        if (result.success === true && result.data !== undefined) {
          const { autonomousEnabled, autoReplyPositive, autoReplyNegative } =
            result.data;
          setEnabled(autonomousEnabled);
          setScope(deriveScope(autoReplyPositive, autoReplyNegative));
        }
      } catch (error) {
        logError("Failed to load auto-reply settings:", error, { locationId });
        toast.error("Failed to load auto-reply settings");
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, [locationId]);

  const toggleEnabled = useCallback(
    async (newEnabled: boolean) => {
      const prevEnabled = enabled;
      setEnabled(newEnabled);
      setIsSaving(true);

      try {
        const { autoReplyPositive, autoReplyNegative } = scopeToFlags(scope);
        const result = await updateAutoReplyPreferences({
          locationId,
          enabled: newEnabled,
          autoReplyPositive,
          autoReplyNegative,
        });
        if (result.success !== true) {
          setEnabled(prevEnabled);
          toast.error("Failed to update settings");
          return false;
        }
        toast.success(
          newEnabled ? "Auto-reply enabled" : "Auto-reply disabled",
        );
        return true;
      } catch (error) {
        logError("Failed to update auto-reply enabled state:", error, {
          locationId,
          newEnabled,
          scope,
        });
        setEnabled(prevEnabled);
        toast.error("Failed to update settings");
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [locationId, enabled, scope],
  );

  const changeScope = useCallback(
    async (newScope: AutoReplyScope) => {
      const prevScope = scope;
      setScope(newScope);
      setIsSaving(true);

      try {
        const { autoReplyPositive, autoReplyNegative } = scopeToFlags(newScope);
        const result = await updateAutoReplyPreferences({
          locationId,
          enabled,
          autoReplyPositive,
          autoReplyNegative,
        });
        if (result.success !== true) {
          setScope(prevScope);
          toast.error("Failed to update settings");
          return false;
        }
        toast.success("Auto-reply scope updated");
        return true;
      } catch (error) {
        logError("Failed to update auto-reply scope:", error, {
          locationId,
          enabled,
          newScope,
        });
        setScope(prevScope);
        toast.error("Failed to update settings");
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [locationId, enabled, scope],
  );

  return {
    enabled,
    scope,
    isLoading,
    isSaving,
    toggleEnabled,
    changeScope,
  };
}

// ============================================================================
// Component
// ============================================================================

export function AutoReplySettingsDialog({
  locationId,
  open,
  onOpenChange,
  onSettingsChange: _onSettingsChange,
}: AutoReplySettingsDialogProps): JSX.Element {
  const t = useTranslations("auto_reply_settings");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [scope, setScope] = useState<AutoReplyScope>("positive_only");
  const [enabled, setEnabled] = useState(false);

  // Unreplied reviews dialog state
  const [showUnrepliedDialog, setShowUnrepliedDialog] = useState(false);
  const [unrepliedData, setUnrepliedData] = useState<{
    count: number;
    reviewIds: string[];
    positiveCount: number;
    negativeCount: number;
  } | null>(null);
  const [isProcessingUnreplied, setIsProcessingUnreplied] = useState(false);

  // Load current settings when dialog opens
  useEffect(() => {
    if (!open) return;

    const load = async (): Promise<void> => {
      setIsLoading(true);
      try {
        const result = await getAutoReplyPreferences({ locationId });
        if (result.success === true && result.data !== undefined) {
          const { autonomousEnabled, autoReplyPositive, autoReplyNegative } =
            result.data;
          setEnabled(autonomousEnabled);
          setScope(deriveScope(autoReplyPositive, autoReplyNegative));
        }
      } catch (error) {
        logError("Failed to load auto-reply settings dialog data:", error, {
          locationId,
        });
        toast.error(t("load_failed"));
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, [locationId, open, t]);

  const handleScopeChange = useCallback(
    async (newScope: AutoReplyScope) => {
      const prevScope = scope;
      setScope(newScope);
      setIsSaving(true);

      try {
        const { autoReplyPositive, autoReplyNegative } = scopeToFlags(newScope);
        const result = await updateAutoReplyPreferences({
          locationId,
          enabled,
          autoReplyPositive,
          autoReplyNegative,
        });
        if (result.success !== true) {
          setScope(prevScope);
          toast.error(t("save_failed"));
        } else {
          toast.success(t("scope_saved"));
        }
      } catch (error) {
        logError("Failed to update auto-reply scope from dialog:", error, {
          locationId,
          enabled,
          newScope,
        });
        setScope(prevScope);
        toast.error(t("save_failed"));
      } finally {
        setIsSaving(false);
      }
    },
    [locationId, enabled, scope, t],
  );

  const handleCheckUnreplied = useCallback(async () => {
    setIsSaving(true);
    try {
      const unrepliedResult = await getUnrepliedReviewsForAutoReply({
        locationId,
        scope,
      });

      if (
        unrepliedResult.success === true &&
        unrepliedResult.data !== undefined &&
        unrepliedResult.data.count > 0
      ) {
        setUnrepliedData(unrepliedResult.data);
        setShowUnrepliedDialog(true);
      } else {
        toast.info("No unreplied reviews to process");
      }
    } catch (error) {
      logError("Failed to check unreplied reviews from dialog:", error, {
        locationId,
        scope,
      });
      toast.error(t("unreplied_check_failed"));
    } finally {
      setIsSaving(false);
    }
  }, [locationId, scope, t]);

  const handleReplyToUnreplied = useCallback(async () => {
    if (!unrepliedData) return;

    setIsProcessingUnreplied(true);
    try {
      const batchResult = await triggerBatchReplyAction({
        locationId,
        reviewIds: unrepliedData.reviewIds,
      });

      if (batchResult.success === true) {
        toast.success(t("batch_reply_started", { count: unrepliedData.count }));
      } else {
        toast.error(t("batch_reply_failed"));
      }
    } catch (error) {
      logError("Failed to trigger unreplied review batch from dialog:", error, {
        locationId,
        reviewCount: unrepliedData.count,
      });
      toast.error(t("batch_reply_failed"));
    } finally {
      setShowUnrepliedDialog(false);
      setIsProcessingUnreplied(false);
      setUnrepliedData(null);
    }
  }, [locationId, unrepliedData, t]);

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md bg-zinc-900 border-orange-500">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-zinc-400" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md bg-zinc-900 border-orange-500">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <Zap className="w-5 h-5 text-emerald-400" />
              {t("title")}
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              {t("how_it_works")}
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 space-y-4">
            {/* Scope Selector */}
            <div>
              <Label className="text-sm text-zinc-300 mb-2 block">
                {t("scope_label")}
              </Label>
              <RadioGroup
                value={scope}
                onValueChange={(v) =>
                  void handleScopeChange(v as AutoReplyScope)
                }
                className="space-y-2"
                disabled={isSaving}
              >
                {/* All Reviews */}
                <label
                  htmlFor="dialog-scope-all"
                  className={cn(
                    "flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors",
                    scope === "all"
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-white/10 hover:border-white/20 bg-zinc-800/50",
                  )}
                >
                  <RadioGroupItem
                    value="all"
                    id="dialog-scope-all"
                    className="mt-0.5"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white">
                        {t("scope_all_title")}
                      </span>
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className="w-3 h-3 fill-amber-400 text-amber-400"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">
                      {t("scope_all_desc")}
                    </p>
                    <div className="flex items-center gap-1 mt-2">
                      <ShieldCheck className="w-3 h-3 text-amber-400" />
                      <span className="text-[10px] text-amber-400">
                        {t("negative_approval_note")}
                      </span>
                    </div>
                  </div>
                </label>

                {/* Positive Only */}
                <label
                  htmlFor="dialog-scope-positive"
                  className={cn(
                    "flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors",
                    scope === "positive_only"
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-white/10 hover:border-white/20 bg-zinc-800/50",
                  )}
                >
                  <RadioGroupItem
                    value="positive_only"
                    id="dialog-scope-positive"
                    className="mt-0.5"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white">
                        {t("scope_positive_title")}
                      </span>
                      <div className="flex gap-0.5">
                        {[4, 5].map((s) => (
                          <Star
                            key={s}
                            className="w-3 h-3 fill-emerald-400 text-emerald-400"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">
                      {t("scope_positive_desc")}
                    </p>
                  </div>
                </label>

                {/* Negative Only */}
                <label
                  htmlFor="dialog-scope-negative"
                  className={cn(
                    "flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors",
                    scope === "negative_only"
                      ? "border-emerald-500/40 bg-emerald-500/10"
                      : "border-white/10 hover:border-white/20 bg-zinc-800/50",
                  )}
                >
                  <RadioGroupItem
                    value="negative_only"
                    id="dialog-scope-negative"
                    className="mt-0.5"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white">
                        {t("scope_negative_title")}
                      </span>
                      <div className="flex gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className="w-3 h-3 fill-red-400 text-red-400"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">
                      {t("scope_negative_desc")}
                    </p>
                    <div className="flex items-center gap-1 mt-2">
                      <ShieldCheck className="w-3 h-3 text-amber-400" />
                      <span className="text-[10px] text-amber-400">
                        {t("always_requires_approval")}
                      </span>
                    </div>
                  </div>
                </label>
              </RadioGroup>
            </div>

            {/* Info */}
            <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-500/5 border border-blue-500/20">
              <Info className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-blue-300/80">{t("how_it_works")}</p>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                void handleCheckUnreplied();
              }}
              disabled={isSaving}
              className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            >
              {t("check_unreplied")}
            </Button>
            <Button
              onClick={() => onOpenChange(false)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {t("done")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unreplied Reviews Dialog */}
      <Dialog open={showUnrepliedDialog} onOpenChange={setShowUnrepliedDialog}>
        <DialogContent className="sm:max-w-md bg-zinc-900 border-orange-500">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <MessageSquarePlus className="w-5 h-5 text-emerald-400" />
              {t("unreplied_dialog_title")}
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              {t("unreplied_dialog_description", {
                count: unrepliedData?.count ?? 0,
              })}
            </DialogDescription>
          </DialogHeader>

          {unrepliedData && (
            <div className="py-3 space-y-2">
              <div className="flex items-center justify-between p-2 rounded-lg bg-zinc-800/50">
                <div className="flex items-center gap-2">
                  <div className="flex">
                    {[4, 5].map((s) => (
                      <Star
                        key={s}
                        className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400"
                      />
                    ))}
                  </div>
                  <span className="text-xs text-zinc-300">
                    {t("positive_reviews")}
                  </span>
                </div>
                <Badge
                  variant="outline"
                  className="border-emerald-500/30 text-emerald-400"
                >
                  {unrepliedData.positiveCount}
                </Badge>
              </div>

              <div className="flex items-center justify-between p-2 rounded-lg bg-zinc-800/50">
                <div className="flex items-center gap-2">
                  <div className="flex">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className="w-3.5 h-3.5 fill-red-400 text-red-400"
                      />
                    ))}
                  </div>
                  <span className="text-xs text-zinc-300">
                    {t("negative_reviews")}
                  </span>
                </div>
                <Badge
                  variant="outline"
                  className="border-red-500/30 text-red-400"
                >
                  {unrepliedData.negativeCount}
                </Badge>
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2 sm:gap-2">
            <Button
              variant="outline"
              onClick={() => setShowUnrepliedDialog(false)}
              disabled={isProcessingUnreplied}
              className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            >
              {t("skip_unreplied")}
            </Button>
            <Button
              onClick={() => {
                void handleReplyToUnreplied();
              }}
              disabled={isProcessingUnreplied}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {isProcessingUnreplied ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                t("reply_to_all")
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ============================================================================
// Helpers
// ============================================================================

function deriveScope(
  autoReplyPositive: boolean,
  autoReplyNegative: boolean,
): AutoReplyScope {
  if (autoReplyPositive && autoReplyNegative) return "all";
  if (autoReplyNegative) return "negative_only";
  return "positive_only";
}

function scopeToFlags(scope: AutoReplyScope): {
  autoReplyPositive: boolean;
  autoReplyNegative: boolean;
} {
  switch (scope) {
    case "all":
      return { autoReplyPositive: true, autoReplyNegative: true };
    case "positive_only":
      return { autoReplyPositive: true, autoReplyNegative: false };
    case "negative_only":
      return { autoReplyPositive: false, autoReplyNegative: true };
  }
}
