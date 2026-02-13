"use client";

import { useState, useEffect, useCallback, type JSX } from "react";
import {
  Zap,
  ZapOff,
  ChevronDown,
  ChevronUp,
  Loader2,
  ShieldCheck,
  Star,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  updateAutoReplyPreferences,
  getAutoReplyPreferences,
} from "@/app/actions/auto-reply";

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
}

// ============================================================================
// Component
// ============================================================================

export function AutoReplySettingsPanel({
  locationId,
}: AutoReplySettingsPanelProps): JSX.Element {
  const t = useTranslations("auto_reply_settings");

  const [isExpanded, setIsExpanded] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [state, setState] = useState<AutoReplyState>({
    enabled: false,
    scope: "positive_only",
  });

  // Load current settings
  useEffect(() => {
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
      } catch {
        // Silently fail — defaults are safe
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, [locationId]);

  const handleToggle = useCallback(
    async (enabled: boolean) => {
      const prev = { ...state };
      setState((s) => ({ ...s, enabled }));

      setIsSaving(true);
      try {
        const { autoReplyPositive, autoReplyNegative } = scopeToFlags(
          state.scope,
        );
        const result = await updateAutoReplyPreferences({
          locationId,
          enabled,
          autoReplyPositive,
          autoReplyNegative,
        });
        if (result.success !== true) {
          setState(prev);
          toast.error(t("save_failed"));
        } else {
          toast.success(enabled ? t("enabled_toast") : t("disabled_toast"));
        }
      } catch {
        setState(prev);
        toast.error(t("save_failed"));
      } finally {
        setIsSaving(false);
      }
    },
    [locationId, state, t],
  );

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
      } catch {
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
      <div className="bg-zinc-900/30 border border-white/10 rounded-xl p-4">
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
        state.enabled
          ? "border-emerald-500/30 bg-emerald-500/5"
          : "border-white/10",
      )}
    >
      {/* Header Row — Always visible */}
      <div className="px-3 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center",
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

          <div>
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
        </div>

        <div className="flex items-center gap-3">
          <Switch
            checked={state.enabled}
            onCheckedChange={(checked) => void handleToggle(checked)}
            disabled={isSaving}
            aria-label={t("toggle_label")}
          />

          {state.enabled && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-zinc-400 hover:text-white h-8 w-8 p-0"
              aria-label={isExpanded ? t("collapse") : t("expand")}
            >
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </Button>
          )}
        </div>
      </div>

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

          {/* Info callout */}
          <div className="flex items-start gap-1.5 p-2 rounded-lg bg-blue-500/5 border border-blue-500/20">
            <Info className="w-3.5 h-3.5 text-blue-400 mt-0.5 flex-shrink-0" />
            <p className="text-[10px] leading-tight text-blue-300/80">
              {t("how_it_works")}
            </p>
          </div>
        </div>
      )}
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
