"use client";

import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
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
    <Card size="compact" className="space-y-4 sm:p-5">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-foreground">
            {t("google_suggestions_title", { count: suggestions.length })}
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {t("google_suggestions_desc")}
          </p>
        </div>
      </div>

      <div className="divide-y divide-border/60 border-t border-border/60">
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
              className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-foreground">
                    {suggestion.displayName || suggestion.attributeId}
                  </span>
                  {suggestion.groupDisplayName && (
                    <Badge variant="outline">
                      {suggestion.groupDisplayName}
                    </Badge>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs">
                  <div>
                    <span className="text-muted-foreground">
                      {t("your_value")}:{" "}
                    </span>
                    <span className="font-medium text-foreground">
                      {yourValueText}
                    </span>
                  </div>
                  <span className="hidden sm:inline text-muted-foreground">
                    •
                  </span>
                  <div>
                    <span className="text-muted-foreground">
                      {t("google_shows")}:{" "}
                    </span>
                    <span className="font-medium text-info">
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
      </div>
    </Card>
  );
}
