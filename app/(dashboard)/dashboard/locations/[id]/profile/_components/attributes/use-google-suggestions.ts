"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import {
  getGoogleSuggestedAttributes,
  updateLocationAttributes,
  type LocationAttribute,
} from "@/app/actions/attributes";

export interface GoogleAttributeSuggestion {
  attributeId: string;
  displayName: string;
  groupDisplayName: string;
  valueType: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL";
  valueMetadata?: Array<{
    value: string;
    displayName: string;
  }>;
  current: LocationAttribute | null;
  google: LocationAttribute | null;
}

interface UseGoogleSuggestionsOptions {
  locationId: string;
  isGoogleExpired?: boolean;
  onApplied?: () => void | Promise<void>;
}

export function useGoogleSuggestions({
  locationId,
  isGoogleExpired = false,
  onApplied,
}: UseGoogleSuggestionsOptions) {
  const t = useTranslations("attributes");
  const languageCode = useLocale().startsWith("ar") ? "ar" : "en";
  const [suggestions, setSuggestions] = useState<GoogleAttributeSuggestion[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onAppliedRef = useRef(onApplied);
  useEffect(() => {
    onAppliedRef.current = onApplied;
  }, [onApplied]);

  const loadSuggestions = useCallback(async (): Promise<void> => {
    if (isGoogleExpired || !locationId) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await getGoogleSuggestedAttributes({
        locationId,
        languageCode,
      });
      if (res?.success && res.data?.suggestions) {
        setSuggestions(res.data.suggestions);
      } else if (res?.error) {
        setError(res.error);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : t("suggestions_load_failed");
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [locationId, isGoogleExpired, languageCode, t]);

  useEffect(() => {
    void loadSuggestions();
  }, [loadSuggestions]);

  const applyChoice = useCallback(
    async (
      attributeId: string,
      choice: "google" | "mine",
    ): Promise<boolean> => {
      const suggestion = suggestions.find((s) => s.attributeId === attributeId);
      if (!suggestion) {
        return false;
      }

      const target =
        choice === "google" ? suggestion.google : suggestion.current;
      const { valueType } = suggestion;

      let payloadItem: {
        name: string;
        valueType: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL";
        values?: Array<string | boolean>;
        repeatedEnumValue?: {
          setValues?: string[];
          unsetValues?: string[];
        };
        uriValues?: Array<{ uri: string }>;
        unset?: boolean;
      };

      if (!target) {
        payloadItem = {
          name: attributeId,
          valueType,
          unset: true,
        };
      } else if (valueType === "BOOL") {
        const raw = target.values?.[0];
        if (raw === true || raw === "true") {
          payloadItem = {
            name: attributeId,
            valueType: "BOOL",
            values: [true],
          };
        } else if (raw === false || raw === "false") {
          payloadItem = {
            name: attributeId,
            valueType: "BOOL",
            values: [false],
          };
        } else {
          payloadItem = {
            name: attributeId,
            valueType: "BOOL",
            unset: true,
          };
        }
      } else if (valueType === "ENUM") {
        const raw = target.values?.[0];
        const strVal =
          raw !== undefined && raw !== null ? String(raw).trim() : "";
        if (strVal !== "" && strVal !== "__not_set__") {
          payloadItem = {
            name: attributeId,
            valueType: "ENUM",
            values: [strVal],
          };
        } else {
          payloadItem = {
            name: attributeId,
            valueType: "ENUM",
            unset: true,
          };
        }
      } else if (valueType === "REPEATED_ENUM") {
        const setValues = target.repeatedEnumValue?.setValues;
        if (Array.isArray(setValues) && setValues.length > 0) {
          payloadItem = {
            name: attributeId,
            valueType: "REPEATED_ENUM",
            repeatedEnumValue: {
              setValues,
              unsetValues: target.repeatedEnumValue?.unsetValues,
            },
          };
        } else {
          payloadItem = {
            name: attributeId,
            valueType: "REPEATED_ENUM",
            unset: true,
          };
        }
      } else if (valueType === "URL") {
        const uri = target.uriValues?.[0]?.uri?.trim();
        if (uri) {
          payloadItem = {
            name: attributeId,
            valueType: "URL",
            uriValues: [{ uri }],
          };
        } else {
          payloadItem = {
            name: attributeId,
            valueType: "URL",
            unset: true,
          };
        }
      } else {
        payloadItem = {
          name: attributeId,
          valueType,
          unset: true,
        };
      }

      try {
        const res = await updateLocationAttributes({
          locationId,
          attributes: [payloadItem],
        });

        if (res?.success) {
          setSuggestions((prev) =>
            prev.filter((item) => item.attributeId !== attributeId),
          );
          toast.success(t("saved_to_google"));
          if (onAppliedRef.current) {
            await onAppliedRef.current();
          }
          return true;
        } else {
          toast.error(res?.error || t("save_failed"));
          return false;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("save_failed");
        toast.error(msg);
        return false;
      }
    },
    [suggestions, locationId, t],
  );

  return {
    suggestions,
    isLoading,
    error,
    applyChoice,
  };
}
