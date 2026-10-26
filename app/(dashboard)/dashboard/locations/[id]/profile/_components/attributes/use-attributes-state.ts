"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import { useLocale } from "next-intl";
import {
  getGroupedAttributes,
  updateLocationAttributes,
} from "@/app/actions/attributes";
import { useServerAction } from "@/hooks/use-server-action";
import type {
  AttributeGroup,
  AttributeMetadata,
  LocationAttribute,
  AttributeItemValue,
  AttributePayloadItem,
} from "./types";
import {
  sortGroups,
  filterGroups,
  calculateAttributeStats,
  getInitialValue,
  isValueEqual,
  buildPayloadItem,
} from "./utils";
import { useAttrTranslations } from "./use-attr-translations";

interface ModifiedEntry {
  value: AttributeItemValue;
  valueType: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL";
  existingValue: LocationAttribute | null;
}

interface UseAttributesStateParams {
  locationId: string;
  primaryCategoryId: string | null;
  regionCode: string;
  initialFilter?: "all" | "missing";
  /** Open the group holding this attribute (the gap the user came from). */
  focusAttributeId?: string | null;
}

export function useAttributesState({
  locationId,
  primaryCategoryId,
  regionCode,
  initialFilter = "all",
  focusAttributeId = null,
}: UseAttributesStateParams) {
  const locale = useLocale();
  const t = useAttrTranslations();

  const [groups, setGroups] = useState<AttributeGroup[]>([]);
  const [modifiedAttributes, setModifiedAttributes] = useState<
    Map<string, ModifiedEntry>
  >(new Map());
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "set" | "missing">(
    initialFilter,
  );
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const {
    execute: executeFetch,
    isPending: isFetching,
    error: fetchError,
  } = useServerAction(getGroupedAttributes, {
    showSuccessToast: false,
    showErrorToast: false,
  });

  const { execute: executeUpdate, isPending: isUpdating } = useServerAction(
    updateLocationAttributes,
    {
      showSuccessToast: false,
      showErrorToast: false,
    },
  );

  const hasPrimaryCategoryId =
    primaryCategoryId !== null &&
    primaryCategoryId !== undefined &&
    primaryCategoryId.trim() !== "";

  const loadAttributes = useCallback(async (): Promise<void> => {
    if (!hasPrimaryCategoryId) return;

    const result = await executeFetch({
      locationId,
      categoryId: primaryCategoryId,
      regionCode: regionCode || "AE",
      languageCode: locale.startsWith("ar") ? "ar" : "en",
    });

    const groupsData = result?.data?.groups;
    if (result?.success && Array.isArray(groupsData)) {
      setGroups(groupsData);
    }
  }, [
    executeFetch,
    hasPrimaryCategoryId,
    locale,
    locationId,
    primaryCategoryId,
    regionCode,
  ]);

  useEffect(() => {
    if (hasPrimaryCategoryId) {
      void loadAttributes();
    }
  }, [hasPrimaryCategoryId, loadAttributes]);

  // Warn about unsaved changes before leaving
  useEffect(() => {
    if (modifiedAttributes.size === 0) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent): void => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return (): void => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [modifiedAttributes.size]);

  const getCurrentValue = useCallback(
    (
      metadata: AttributeMetadata,
      existingValue: LocationAttribute | null,
    ): AttributeItemValue => {
      const modified = modifiedAttributes.get(metadata.attributeId);
      if (modified !== undefined) {
        return modified.value;
      }
      return getInitialValue(metadata, existingValue);
    },
    [modifiedAttributes],
  );

  const handleAttributeChange = useCallback(
    (
      attributeId: string,
      valueType: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL",
      newValue: AttributeItemValue,
    ): void => {
      let existingVal: LocationAttribute | null = null;
      let targetMeta: AttributeMetadata | null = null;

      for (const grp of groups) {
        const found = grp.attributes.find(
          (a) => a.metadata.attributeId === attributeId,
        );
        if (found) {
          existingVal = found.value;
          targetMeta = found.metadata;
          break;
        }
      }

      const initialVal = targetMeta
        ? getInitialValue(targetMeta, existingVal)
        : null;

      setModifiedAttributes((prev) => {
        const next = new Map(prev);
        if (targetMeta && isValueEqual(valueType, newValue, initialVal)) {
          next.delete(attributeId);
        } else {
          next.set(attributeId, {
            value: newValue,
            valueType,
            existingValue: existingVal,
          });
        }
        return next;
      });
    },
    [groups],
  );

  const handleDiscard = useCallback((): void => {
    setModifiedAttributes(new Map());
    toast.info(t("changes_discarded"));
  }, [t]);

  const handleSave = useCallback(async (): Promise<void> => {
    if (modifiedAttributes.size === 0) {
      toast.info(t("no_changes_to_save"));
      return;
    }

    const payload: AttributePayloadItem[] = Array.from(
      modifiedAttributes.entries(),
    ).map(([attrId, entry]) =>
      buildPayloadItem(
        attrId,
        entry.valueType,
        entry.value,
        entry.existingValue,
      ),
    );

    const result = await executeUpdate({
      locationId,
      attributes: payload as never,
    });

    if (result?.success) {
      toast.success(t("saved_to_google"));
      setModifiedAttributes(new Map());
      await loadAttributes();
    } else {
      toast.error(result?.error ?? t("save_failed"));
    }
  }, [executeUpdate, loadAttributes, locationId, modifiedAttributes, t]);

  // Order groups for nightclub/restaurant owner by attribute ids
  const sortedGroups = useMemo(() => sortGroups(groups), [groups]);

  // Expand first group by default
  useEffect(() => {
    if (sortedGroups.length > 0 && expandedGroups.size === 0) {
      const holder = sortedGroups.find((g) =>
        g.attributes.some((a) => a.metadata.attributeId === focusAttributeId),
      );
      setExpandedGroups(new Set([(holder ?? sortedGroups[0]).groupName]));
    }
  }, [sortedGroups, expandedGroups.size, focusAttributeId]);

  // Filter groups by query and active tab
  const filteredGroups = useMemo(
    () =>
      filterGroups(sortedGroups, searchQuery, activeFilter, getCurrentValue),
    [sortedGroups, searchQuery, activeFilter, getCurrentValue],
  );

  // Configuration statistics
  const stats = useMemo(
    () => calculateAttributeStats(sortedGroups, getCurrentValue),
    [sortedGroups, getCurrentValue],
  );

  const hasSearchQuery = searchQuery.trim() !== "";
  const hasFetchError =
    fetchError !== null && fetchError !== undefined && fetchError !== "";

  const isGroupExpanded = (groupName: string): boolean => {
    if (hasSearchQuery) return true;
    return expandedGroups.has(groupName);
  };

  const toggleGroup = (groupName: string): void => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupName)) {
        next.delete(groupName);
      } else {
        next.add(groupName);
      }
      return next;
    });
  };

  return {
    groups,
    sortedGroups,
    filteredGroups,
    stats,
    modifiedAttributes,
    searchQuery,
    setSearchQuery,
    activeFilter,
    setActiveFilter,
    isFetching,
    fetchError,
    isUpdating,
    hasPrimaryCategoryId,
    hasSearchQuery,
    hasFetchError,
    loadAttributes,
    getCurrentValue,
    handleAttributeChange,
    handleDiscard,
    handleSave,
    isGroupExpanded,
    toggleGroup,
  };
}
