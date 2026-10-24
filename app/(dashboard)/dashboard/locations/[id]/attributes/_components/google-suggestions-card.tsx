"use client";

import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { LocationAttribute } from "@/app/actions/attributes";
import {
  useGoogleSuggestions,
  type GoogleAttributeSuggestion,
} from "./use-google-suggestions";

interface GoogleSuggestionsCardProps {
  locationId: string;
  isGoogleExpired?: boolean;
  onApplied?: () => void | Promise<void>;
  suggestions?: GoogleAttributeSuggestion[];
  applyChoice?: (
    attributeId: string,
    choice: "google" | "mine",
  ) => Promise<boolean>;
}

type TranslationFn = ReturnType<typeof useTranslations<"attributes">>;

function formatAttributeValue(
  suggestion: GoogleAttributeSuggestion,
  attr: LocationAttribute | null,
  t: TranslationFn,
): string {
  if (!attr) {
    return t("not_set");
  }

  const { valueType, valueMetadata } = suggestion;

  if (valueType === "BOOL") {
    const raw = attr.values?.[0];
    if (raw === true || raw === "true") return t("yes");
    if (raw === false || raw === "false") return t("no");
    return t("not_set");
  }

  if (valueType === "ENUM") {
    const raw = attr.values?.[0];
    if (
      raw === undefined ||
      raw === null ||
      raw === "" ||
      raw === "__not_set__"
    ) {
      return t("not_set");
    }
    const strVal = String(raw);
    const meta = valueMetadata?.find((m) => m.value === strVal);
    return meta?.displayName || strVal;
  }

  if (valueType === "REPEATED_ENUM") {
    const setValues = attr.repeatedEnumValue?.setValues;
    if (!Array.isArray(setValues) || setValues.length === 0) {
      return t("not_set");
    }
    return setValues
      .map((val) => {
        const meta = valueMetadata?.find((m) => m.value === val);
        return meta?.displayName || val;
      })
      .join(", ");
  }

  if (valueType === "URL") {
    const uri = attr.uriValues?.[0]?.uri?.trim();
    if (uri) return uri;
    return t("not_set");
  }

  return t("not_set");
}

export function GoogleSuggestionsCard({
  locationId,
  isGoogleExpired = false,
  onApplied,
  suggestions: propSuggestions,
  applyChoice: propApplyChoice,
}: GoogleSuggestionsCardProps): React.JSX.Element | null {
  const t = useTranslations("attributes");

  const hookResult = useGoogleSuggestions({
    locationId,
    isGoogleExpired,
    onApplied,
  });

  const suggestions = propSuggestions ?? hookResult.suggestions;
  const applyChoice = propApplyChoice ?? hookResult.applyChoice;

  const [activeAction, setActiveAction] = useState<{
    attributeId: string;
    choice: "google" | "mine";
  } | null>(null);

  if (!suggestions || suggestions.length === 0) {
    return null;
  }

  const handleAction = async (
    attributeId: string,
    choice: "google" | "mine",
  ): Promise<void> => {
    setActiveAction({ attributeId, choice });
    try {
      await applyChoice(attributeId, choice);
    } finally {
      setActiveAction(null);
    }
  };

  return (
    <Card
      size="compact"
      className="border-info-border/20 bg-info-bg/5 sm:p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info-bg/10 text-info">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-ui-12">
            {t("google_suggestions_title", { count: suggestions.length })}
          </h3>
          <p className="text-sm text-ui-7 mt-0.5">
            {t("google_suggestions_desc")}
          </p>
        </div>
      </div>

      {/* Suggestion Rows */}
      <Card
        size="compact"
        className="divide-y divide-ui-3/80 bg-ui-2/60 overflow-hidden p-0"
      >
        {suggestions.map((suggestion) => {
          const isRowBusy =
            activeAction?.attributeId === suggestion.attributeId;
          const isApplyingGoogle =
            isRowBusy && activeAction.choice === "google";
          const isKeepingMine = isRowBusy && activeAction.choice === "mine";

          const yourValueText = formatAttributeValue(
            suggestion,
            suggestion.current,
            t,
          );
          const googleValueText = formatAttributeValue(
            suggestion,
            suggestion.google,
            t,
          );

          return (
            <div
              key={suggestion.attributeId}
              className="flex flex-col sm:flex-row sm:items-center justify-between p-4 gap-3 sm:gap-4"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-sm text-ui-12">
                    {suggestion.displayName || suggestion.attributeId}
                  </span>
                  {suggestion.groupDisplayName && (
                    <span className="text-caption text-ui-7 px-2 py-0.5 rounded-md bg-ui-3/80 border border-ui-4/50">
                      {suggestion.groupDisplayName}
                    </span>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs">
                  <div>
                    <span className="text-ui-6">{t("your_value")}: </span>
                    <span className="text-ui-8 font-medium">
                      {yourValueText}
                    </span>
                  </div>
                  <span className="hidden sm:inline text-muted-foreground">
                    •
                  </span>
                  <div>
                    <span className="text-ui-6">{t("google_shows")}: </span>
                    <span className="text-info font-medium">
                      {googleValueText}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isGoogleExpired || isRowBusy}
                  onClick={() => {
                    void handleAction(suggestion.attributeId, "google");
                  }}
                  className="border-info-border/30 text-info hover:bg-info-bg/10 hover:text-info gap-1.5"
                >
                  {isApplyingGoogle && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>{t("use_google")}</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isGoogleExpired || isRowBusy}
                  onClick={() => {
                    void handleAction(suggestion.attributeId, "mine");
                  }}
                  className="gap-1.5"
                >
                  {isKeepingMine && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>{t("keep_mine")}</span>
                </Button>
              </div>
            </div>
          );
        })}
      </Card>
    </Card>
  );
}
