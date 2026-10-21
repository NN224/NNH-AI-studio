"use client";

import { useState, useEffect, useCallback, useRef, type JSX } from "react";
import {
  Zap,
  ZapOff,
  Loader2,
  ShieldCheck,
  Star,
  Info,
  MessageSquarePlus,
  Eye,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useUserPlan } from "@/hooks/use-user-plan";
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
  getAutoReplyStatsAction,
} from "@/app/actions/auto-reply";
import { triggerBatchReplyAction } from "@/app/actions/reviews";
import { logError } from "@/lib/logger";

// ============================================================================
// Types
// ============================================================================

type AutoReplyScope = "all" | "positive_only" | "negative_only";

interface AutoReplyState {
  enabled: boolean;
  scope: AutoReplyScope;
}

interface AutoReplySettingsPanelProps {
  locationId: string;
  initialPreferences?: {
    autonomousEnabled: boolean;
    autoReplyPositive: boolean;
    autoReplyNegative: boolean;
  } | null;
}

// ============================================================================
// Component
// ============================================================================

export function AutoReplySettingsPanel({
  locationId,
  initialPreferences,
}: AutoReplySettingsPanelProps): JSX.Element {
  const t = useTranslations("auto_reply_settings");
  const tPlan = useTranslations("plan");
  const { features: planFeatures, isLoading: isPlanLoading } = useUserPlan();
  const hasAutoReplyFeature = planFeatures.autoReply;

  const [isExpanded, setIsExpanded] = useState(
    () => initialPreferences?.autonomousEnabled ?? false,
  );
  const [isLoading, setIsLoading] = useState(!initialPreferences);
  const [isSaving, setIsSaving] = useState(false);
  const [state, setState] = useState<AutoReplyState>(() => {
    if (initialPreferences) {
      return {
        enabled: initialPreferences.autonomousEnabled,
        scope: deriveScope(
          initialPreferences.autoReplyPositive,
          initialPreferences.autoReplyNegative,
        ),
      };
    }
    return {
      enabled: false,
      scope: "positive_only",
    };
  });
  const skipInitialLoadRef = useRef(Boolean(initialPreferences));

  // Auto-reply stats
  const [autoReplyStats, setAutoReplyStats] = useState<{
    repliesSentToday: number;
    pendingApproval: number;
  } | null>(null);

  // Unreplied reviews dialog state
  const [showUnrepliedDialog, setShowUnrepliedDialog] = useState(false);
  const [unrepliedData, setUnrepliedData] = useState<{
    count: number;
    reviewIds: string[];
    positiveCount: number;
    negativeCount: number;
  } | null>(null);
  const [isProcessingUnreplied, setIsProcessingUnreplied] = useState(false);
  const [pendingEnableState, setPendingEnableState] = useState<{
    scope: AutoReplyScope;
  } | null>(null);

  // Auto-expand when enabled
  useEffect(() => {
    if (state.enabled) {
      setIsExpanded(true);
    }
  }, [state.enabled]);

  // Load current settings (skip initial fetch if preloaded from server page)
  useEffect(() => {
    if (skipInitialLoadRef.current) {
      skipInitialLoadRef.current = false;
      return;
    }
    const load = async (): Promise<void> => {
      setIsLoading(true);
      try {
        const result = await getAutoReplyPreferences({ locationId });
        if (result.success === true && result.data !== undefined) {
          const { autonomousEnabled, autoReplyPositive, autoReplyNegative } =
            result.data;
          setState({
            enabled: autonomousEnabled,
            scope: deriveScope(autoReplyPositive, autoReplyNegative),
          });
        }
      } catch (error) {
        logError("Failed to load auto-reply settings:", error, { locationId });
        toast.error(t("load_failed"));
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, [locationId, t]);

  // Load auto-reply stats when enabled
  useEffect(() => {
    if (!state.enabled) {
      setAutoReplyStats(null);
      return;
    }
    const loadStats = async (): Promise<void> => {
      try {
        const result = await getAutoReplyStatsAction({ locationId });
        if (result.success === true && result.data !== undefined) {
          setAutoReplyStats(result.data);
        }
      } catch (error) {
        logError("Failed to load auto-reply stats:", error, { locationId });
        setAutoReplyStats(null);
      }
    };
    void loadStats();
  }, [locationId, state.enabled, t]);

  // Save auto-reply preferences (used after dialog decision)
  const saveAutoReplyPreferences = useCallback(
    async (enabled: boolean, scope: AutoReplyScope) => {
      const prev = { ...state };
      setState((s) => ({ ...s, enabled, scope }));

      setIsSaving(true);
      try {
        const { autoReplyPositive, autoReplyNegative } = scopeToFlags(scope);
        const result = await updateAutoReplyPreferences({
          locationId,
          enabled,
          autoReplyPositive,
          autoReplyNegative,
        });
        if (result.success !== true) {
          setState(prev);
          toast.error(t("save_failed"));
          return false;
        }
        toast.success(enabled ? t("enabled_toast") : t("disabled_toast"));
        return true;
      } catch (error) {
        logError("Failed to save auto-reply settings:", error, {
          locationId,
          enabled,
          scope,
        });
        setState(prev);
        toast.error(t("save_failed"));
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [locationId, state, t],
  );

  const handleToggle = useCallback(
    async (enabled: boolean) => {
      // If enabling without feature entitlement, block with error toast
      if (enabled && !hasAutoReplyFeature) {
        toast.error(tPlan("upgrade_required_desc"));
        return;
      }

      // If disabling, just save directly
      if (!enabled) {
        await saveAutoReplyPreferences(enabled, state.scope);
        return;
      }

      // If enabling, check for unreplied reviews first
      setIsSaving(true);
      try {
        const unrepliedResult = await getUnrepliedReviewsForAutoReply({
          locationId,
          scope: state.scope,
        });

        if (
          unrepliedResult.success === true &&
          unrepliedResult.data !== undefined &&
          unrepliedResult.data.count > 0
        ) {
          // Has unreplied reviews - show dialog
          setUnrepliedData(unrepliedResult.data);
          setPendingEnableState({ scope: state.scope });
          setShowUnrepliedDialog(true);
          setIsSaving(false);
        } else {
          // No unreplied reviews - enable directly
          setIsSaving(false);
          await saveAutoReplyPreferences(enabled, state.scope);
        }
      } catch (error) {
        logError("Failed to check unreplied reviews before enabling:", error, {
          locationId,
          scope: state.scope,
        });
        setIsSaving(false);
        toast.error(t("unreplied_check_failed"));
      }
    },
    [
      locationId,
      state.scope,
      saveAutoReplyPreferences,
      t,
      hasAutoReplyFeature,
      tPlan,
    ],
  );

  // Handle dialog: reply to unreplied reviews
  const handleReplyToUnreplied = useCallback(async () => {
    if (!unrepliedData || !pendingEnableState) return;

    setIsProcessingUnreplied(true);
    try {
      // First enable auto-reply
      const saved = await saveAutoReplyPreferences(
        true,
        pendingEnableState.scope,
      );
      if (!saved) {
        setShowUnrepliedDialog(false);
        setIsProcessingUnreplied(false);
        return;
      }

      // Then trigger batch reply for unreplied reviews
      const batchResult = await triggerBatchReplyAction({
        locationId,
        reviewIds: unrepliedData.reviewIds,
        mode: "auto_post",
      });

      if (batchResult.success === true) {
        toast.success(t("batch_reply_started", { count: unrepliedData.count }));
      } else {
        toast.error(t("batch_reply_failed"));
      }
    } catch (error) {
      logError("Failed to trigger batch auto-reply:", error, {
        locationId,
        reviewCount: unrepliedData.count,
      });
      toast.error(t("batch_reply_failed"));
    } finally {
      setShowUnrepliedDialog(false);
      setIsProcessingUnreplied(false);
      setPendingEnableState(null);
      setUnrepliedData(null);
    }
  }, [
    locationId,
    unrepliedData,
    pendingEnableState,
    saveAutoReplyPreferences,
    t,
  ]);

  // Handle dialog: skip unreplied reviews
  const handleSkipUnreplied = useCallback(async () => {
    if (!pendingEnableState) return;

    setIsProcessingUnreplied(true);
    try {
      await saveAutoReplyPreferences(true, pendingEnableState.scope);
    } finally {
      setShowUnrepliedDialog(false);
      setIsProcessingUnreplied(false);
      setPendingEnableState(null);
      setUnrepliedData(null);
    }
  }, [pendingEnableState, saveAutoReplyPreferences]);

  const handleScopeChange = useCallback(
    async (scope: AutoReplyScope) => {
      const prev = { ...state };
      setState((s) => ({ ...s, scope }));

      setIsSaving(true);
      try {
        const { autoReplyPositive, autoReplyNegative } = scopeToFlags(scope);
        const result = await updateAutoReplyPreferences({
          locationId,
          enabled: state.enabled,
          autoReplyPositive,
          autoReplyNegative,
        });
        if (result.success !== true) {
          setState(prev);
          toast.error(t("save_failed"));
        } else {
          toast.success(t("scope_saved"));
        }
      } catch (error) {
        logError("Failed to update auto-reply scope:", error, {
          locationId,
          enabled: state.enabled,
          scope,
        });
        setState(prev);
        toast.error(t("save_failed"));
      } finally {
        setIsSaving(false);
      }
    },
    [locationId, state, t],
  );

  if (isLoading) {
    return (
      <div className="bg-zinc-900/30 border rounded-xl p-4">
        <div className="flex items-center gap-3">
          <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
          <span className="text-sm text-zinc-400">{t("loading")}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "bg-zinc-900/30 border rounded-xl overflow-hidden transition-colors",
        state.enabled ? "bg-emerald-500/5" : "",
      )}
    >
      {/* Header Row — Always visible */}
      <div className="px-3 py-2.5 flex items-center justify-between">
        <button
          type="button"
          className="flex items-center gap-2 flex-1 min-w-0 text-start"
          onClick={() => setIsExpanded((prev) => !prev)}
        >
          <div
            className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0",
              state.enabled
                ? "bg-emerald-500/20 text-emerald-400"
                : "bg-zinc-800 text-zinc-400",
            )}
          >
            {state.enabled ? (
              <Zap className="w-3.5 h-3.5" />
            ) : (
              <ZapOff className="w-3.5 h-3.5" />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-white">
                {t("title")}
              </span>
              {state.enabled && (
                <Badge
                  variant="outline"
                  className="text-[10px] border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                >
                  {t("active")}
                </Badge>
              )}
            </div>
            <p className="text-[10px] text-zinc-400 mt-0.5 leading-tight">
              {state.enabled
                ? scopeDescription(state.scope, t)
                : t("subtitle_off")}
            </p>
          </div>

          <ChevronDown
            className={cn(
              "w-4 h-4 text-zinc-500 transition-transform flex-shrink-0",
              isExpanded && "rotate-180",
            )}
          />
        </button>

        <Switch
          checked={state.enabled}
          onCheckedChange={(checked) => void handleToggle(checked)}
          disabled={isSaving || !hasAutoReplyFeature}
          aria-label={t("toggle_label")}
          className="ms-2"
        />
      </div>

      {/* Upgrade Banner for Free Users */}
      {!hasAutoReplyFeature && !isPlanLoading && (
        <div className="mx-3 mb-2.5 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-amber-400">
                {tPlan("upgrade_required_title")}
              </p>
              <p className="text-zinc-400 text-[11px] mt-0.5">
                {tPlan("upgrade_required_desc")}{" "}
                {t.has("free_plan_drafts_note")
                  ? t("free_plan_drafts_note")
                  : "Free accounts still receive AI reply drafts for approval."}
              </p>
            </div>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="text-xs h-7 border-amber-500/30 text-amber-400 hover:bg-amber-500/20 shrink-0 self-start sm:self-auto"
            >
              <Link href="/pricing">{tPlan("upgrade_cta")}</Link>
            </Button>
          </div>
        </div>
      )}

      {/* Expanded Settings */}
      {isExpanded && (
        <div
          className={cn(
            "px-3 pb-3 pt-1 border-t border-white/5 space-y-2.5",
            !state.enabled && "opacity-50 pointer-events-none",
          )}
        >
          {/* Scope Selector */}
          <div>
            <Label className="text-[11px] text-zinc-300 mb-1.5 block">
              {t("scope_label")}
            </Label>
            <RadioGroup
              value={state.scope}
              onValueChange={(v) => void handleScopeChange(v as AutoReplyScope)}
              className="space-y-1.5"
              disabled={isSaving}
            >
              {/* All Reviews */}
              <label
                htmlFor="scope-all"
                className={cn(
                  "flex items-start gap-2 p-2 rounded-lg border cursor-pointer transition-colors",
                  state.scope === "all"
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-white/10 hover:border-white/20 bg-zinc-900/30",
                )}
              >
                <RadioGroupItem value="all" id="scope-all" className="mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-white">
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
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {t("scope_all_desc")}
                  </p>
                  <div className="flex items-center gap-1 mt-1.5">
                    <ShieldCheck className="w-3 h-3 text-amber-400" />
                    <span className="text-[10px] text-amber-400">
                      {t("negative_approval_note")}
                    </span>
                  </div>
                </div>
              </label>

              {/* Positive Only */}
              <label
                htmlFor="scope-positive"
                className={cn(
                  "flex items-start gap-2 p-2 rounded-lg border cursor-pointer transition-colors",
                  state.scope === "positive_only"
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-white/10 hover:border-white/20 bg-zinc-900/30",
                )}
              >
                <RadioGroupItem
                  value="positive_only"
                  id="scope-positive"
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-white">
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
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {t("scope_positive_desc")}
                  </p>
                </div>
              </label>

              {/* Negative Only (Manual Approval) */}
              <label
                htmlFor="scope-negative"
                className={cn(
                  "flex items-start gap-2 p-2 rounded-lg border cursor-pointer transition-colors",
                  state.scope === "negative_only"
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-white/10 hover:border-white/20 bg-zinc-900/30",
                )}
              >
                <RadioGroupItem
                  value="negative_only"
                  id="scope-negative"
                  className="mt-0.5"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-medium text-white">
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
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {t("scope_negative_desc")}
                  </p>
                  <div className="flex items-center gap-1 mt-1.5">
                    <ShieldCheck className="w-3 h-3 text-amber-400" />
                    <span className="text-[10px] text-amber-400">
                      {t("always_requires_approval")}
                    </span>
                  </div>
                </div>
              </label>
            </RadioGroup>
          </div>

          {/* Sample Reply Preview */}
          {state.enabled && (
            <div className="space-y-1.5">
              <Label className="text-[11px] text-zinc-300 flex items-center gap-1.5">
                <Eye className="w-3 h-3" />
                {t("preview_label")}
              </Label>
              <div className="bg-zinc-900/50 border border-border rounded-lg p-2.5">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span className="text-zinc-500 text-[10px] ms-1">
                    {t("sample_review")}
                  </span>
                </div>
                <p className="text-zinc-500 text-[10px] italic mb-2">
                  &quot;{t("sample_review_text")}&quot;
                </p>
                <div className="border-s-2 border-emerald-500/50 ps-2">
                  <p className="text-zinc-400 text-[10px] leading-relaxed">
                    {t("sample_reply_text")}
                  </p>
                </div>
                <p className="text-zinc-600 text-[9px] mt-1.5">
                  {t("preview_note")}
                </p>
              </div>
            </div>
          )}

          {/* Auto-Reply Stats */}
          {autoReplyStats && state.enabled && (
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-zinc-900/50 rounded-lg p-2 text-center">
                <span className="text-emerald-400 text-lg font-bold block">
                  {autoReplyStats.repliesSentToday}
                </span>
                <span className="text-zinc-500 text-[10px]">
                  {t("sent_today")}
                </span>
              </div>
              <div className="bg-zinc-900/50 rounded-lg p-2 text-center">
                <span
                  className={cn(
                    "text-lg font-bold block",
                    autoReplyStats.pendingApproval > 0
                      ? "text-amber-400"
                      : "text-zinc-400",
                  )}
                >
                  {autoReplyStats.pendingApproval}
                </span>
                <span className="text-zinc-500 text-[10px]">
                  {t("pending_approval")}
                </span>
              </div>
            </div>
          )}

          {/* Info callout */}
          <div className="flex items-start gap-1.5 p-2 rounded-lg bg-blue-500/5 border border-blue-500/20">
            <Info className="w-3.5 h-3.5 text-blue-400 mt-0.5 flex-shrink-0" />
            <p className="text-[10px] leading-tight text-blue-300/80">
              {t("how_it_works")}
            </p>
          </div>
        </div>
      )}

      {/* Unreplied Reviews Dialog */}
      <Dialog open={showUnrepliedDialog} onOpenChange={setShowUnrepliedDialog}>
        <DialogContent className="sm:max-w-md bg-zinc-900 border-border">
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

              {unrepliedData.negativeCount > 0 && (
                <div className="flex items-center gap-1.5 mt-2 text-amber-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span className="text-[10px]">
                    {t("negative_will_need_approval")}
                  </span>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="flex gap-2 sm:gap-2">
            <Button
              variant="outline"
              onClick={() => {
                void handleSkipUnreplied();
              }}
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
    </div>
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
  return "positive_only"; // default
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

function scopeDescription(
  scope: AutoReplyScope,
  t: (key: string) => string,
): string {
  switch (scope) {
    case "all":
      return t("desc_all");
    case "positive_only":
      return t("desc_positive");
    case "negative_only":
      return t("desc_negative");
  }
}
