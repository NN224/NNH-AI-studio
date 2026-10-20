import type {
  AttributeGroup,
  AttributeMetadata,
  LocationAttribute,
  AttributeItemValue,
} from "./types";
import {
  CATEGORY_ORDER,
  classifyGroup,
  isSocialAttribute,
  getAttributeDisplayName,
  isAttributeConfigured,
} from "./utils";

export function sortGroups(groups: AttributeGroup[]): AttributeGroup[] {
  const cleanGroups = groups
    .map((g) => ({
      ...g,
      attributes: g.attributes.filter(
        (a) => !isSocialAttribute(a.metadata.attributeId),
      ),
    }))
    .filter((g) => g.attributes.length > 0);

  return [...cleanGroups].sort((a, b) => {
    const catA = classifyGroup(a);
    const catB = classifyGroup(b);
    const orderDiff = CATEGORY_ORDER[catA] - CATEGORY_ORDER[catB];
    if (orderDiff !== 0) return orderDiff;
    return a.groupName.localeCompare(b.groupName);
  });
}

export function filterGroups(
  sortedGroups: AttributeGroup[],
  searchQuery: string,
  activeFilter: "all" | "set" | "missing",
  getCurrentValue: (
    metadata: AttributeMetadata,
    value: LocationAttribute | null,
  ) => AttributeItemValue,
): AttributeGroup[] {
  const query = searchQuery.trim().toLowerCase();

  return sortedGroups
    .map((group) => {
      const matchingAttributes = group.attributes.filter(
        ({ metadata, value }) => {
          const curVal = getCurrentValue(metadata, value);
          const isSet = isAttributeConfigured(metadata, curVal);

          const displayName = getAttributeDisplayName(metadata).toLowerCase();
          const matchesSearch = query === "" || displayName.includes(query);

          const matchesFilter =
            activeFilter === "all" ||
            (activeFilter === "set" && isSet) ||
            (activeFilter === "missing" && !isSet);

          return matchesSearch && matchesFilter;
        },
      );

      return {
        ...group,
        attributes: matchingAttributes,
      };
    })
    .filter((g) => g.attributes.length > 0);
}

export function calculateAttributeStats(
  sortedGroups: AttributeGroup[],
  getCurrentValue: (
    metadata: AttributeMetadata,
    value: LocationAttribute | null,
  ) => AttributeItemValue,
): { total: number; set: number; missing: number } {
  const total = sortedGroups.reduce((sum, g) => sum + g.attributes.length, 0);
  const set = sortedGroups.reduce(
    (sum, g) =>
      sum +
      g.attributes.filter(({ metadata, value }) =>
        isAttributeConfigured(metadata, getCurrentValue(metadata, value)),
      ).length,
    0,
  );
  return { total, set, missing: Math.max(0, total - set) };
}
