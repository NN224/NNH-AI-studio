"use client";

import type { JSX } from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { useAutoReplySettings } from "./use-auto-reply-settings";
import { AutoReplyHeader } from "./auto-reply-header";
import { AutoReplyUpgradeBanner } from "./auto-reply-upgrade-banner";
import { AutoReplyScopeSelector } from "./auto-reply-scope-selector";
import { AutoReplyPreviewCard } from "./auto-reply-preview-card";
import { AutoReplyStatsCards } from "./auto-reply-stats-cards";
import { AutoReplyInfoCallout } from "./auto-reply-info-callout";
import { UnrepliedReviewsDialog } from "./unreplied-reviews-dialog";
import type { AutoReplyInitialPreferences } from "./auto-reply-settings-helpers";

interface AutoReplySettingsPanelProps {
  locationId: string;
  initialPreferences?: AutoReplyInitialPreferences | null;
}

export function AutoReplySettingsPanel({
  locationId,
  initialPreferences,
}: AutoReplySettingsPanelProps): JSX.Element {
  const t = useTranslations("auto_reply_settings");
  const {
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
  } = useAutoReplySettings({ locationId, initialPreferences });

  if (isLoading) {
    return (
      <div className="bg-ui-2/30 border rounded-xl p-4">
        <div className="flex items-center gap-3">
          <Loader2 className="w-4 h-4 animate-spin text-ui-7" />
          <span className="text-sm text-ui-7">{t("loading")}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "bg-ui-2/30 border rounded-xl overflow-hidden transition-colors",
        state.enabled ? "bg-emerald-500/5" : "",
      )}
    >
      {/* Header Row — Always visible */}
      <AutoReplyHeader
        enabled={state.enabled}
        scope={state.scope}
        isExpanded={isExpanded}
        isSaving={isSaving}
        hasAutoReplyFeature={hasAutoReplyFeature}
        onToggle={(checked) => void handleToggle(checked)}
        onToggleExpanded={() => setIsExpanded((prev) => !prev)}
      />

      {/* Upgrade Banner for Free Users */}
      {!hasAutoReplyFeature && !isPlanLoading && <AutoReplyUpgradeBanner />}

      {/* Expanded Settings */}
      {isExpanded && (
        <div
          className={cn(
            "px-3 pb-3 pt-1 border-t border-ui-12/5 space-y-2.5",
            !state.enabled && "opacity-50 pointer-events-none",
          )}
        >
          {/* Scope Selector */}
          <AutoReplyScopeSelector
            scope={state.scope}
            disabled={isSaving}
            onScopeChange={(scope) => void handleScopeChange(scope)}
          />

          {/* Sample Reply Preview */}
          {state.enabled && <AutoReplyPreviewCard />}

          {/* Auto-Reply Stats */}
          {autoReplyStats && state.enabled && (
            <AutoReplyStatsCards stats={autoReplyStats} />
          )}

          {/* Info callout */}
          <AutoReplyInfoCallout />
        </div>
      )}

      {/* Unreplied Reviews Dialog */}
      <UnrepliedReviewsDialog
        open={showUnrepliedDialog}
        onOpenChange={setShowUnrepliedDialog}
        unrepliedData={unrepliedData}
        isProcessing={isProcessingUnreplied}
        onSkip={() => {
          void handleSkipUnreplied();
        }}
        onReply={() => {
          void handleReplyToUnreplied();
        }}
      />
    </div>
  );
}
