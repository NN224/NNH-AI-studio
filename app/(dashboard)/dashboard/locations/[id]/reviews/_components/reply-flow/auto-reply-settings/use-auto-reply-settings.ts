"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { useUserPlan } from "@/hooks/use-user-plan";
import {
  updateAutoReplyPreferences,
  getAutoReplyPreferences,
  getUnrepliedReviewsForAutoReply,
  getAutoReplyStatsAction,
} from "@/app/actions/auto-reply";
import { triggerBatchReplyAction } from "@/app/actions/reviews";
import { logError } from "@/lib/logger";
import {
  deriveScope,
  scopeToFlags,
  type AutoReplyInitialPreferences,
  type AutoReplyScope,
  type AutoReplyState,
  type AutoReplyStats,
  type UnrepliedData,
} from "./auto-reply-settings-helpers";

interface UseAutoReplySettingsParams {
  locationId: string;
  initialPreferences?: AutoReplyInitialPreferences | null;
}

export function useAutoReplySettings({
  locationId,
  initialPreferences,
}: UseAutoReplySettingsParams): {
  isPlanLoading: boolean;
  hasAutoReplyFeature: boolean;
  isExpanded: boolean;
  setIsExpanded: Dispatch<SetStateAction<boolean>>;
  isLoading: boolean;
  isSaving: boolean;
  state: AutoReplyState;
  autoReplyStats: AutoReplyStats | null;
  showUnrepliedDialog: boolean;
  setShowUnrepliedDialog: Dispatch<SetStateAction<boolean>>;
  unrepliedData: UnrepliedData | null;
  isProcessingUnreplied: boolean;
  handleToggle: (enabled: boolean) => Promise<void>;
  handleScopeChange: (scope: AutoReplyScope) => Promise<void>;
  handleReplyToUnreplied: () => Promise<void>;
  handleSkipUnreplied: () => Promise<void>;
} {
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
  const [autoReplyStats, setAutoReplyStats] = useState<AutoReplyStats | null>(
    null,
  );

  // Unreplied reviews dialog state
  const [showUnrepliedDialog, setShowUnrepliedDialog] = useState(false);
  const [unrepliedData, setUnrepliedData] = useState<UnrepliedData | null>(
    null,
  );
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

  return {
    isPlanLoading,
    hasAutoReplyFeature,
    isExpanded,
    setIsExpanded,
    isLoading,
    isSaving,
    state,
    autoReplyStats,
    showUnrepliedDialog,
    setShowUnrepliedDialog,
    unrepliedData,
    isProcessingUnreplied,
    handleToggle,
    handleScopeChange,
    handleReplyToUnreplied,
    handleSkipUnreplied,
  };
}
