"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type {
  AttributeGroup,
  AttributeMetadata,
  LocationAttribute,
  AttributeItemValue,
} from "./types";
import { classifyGroup, getGroupCategoryVisuals } from "./utils";
import { AttributeItem } from "./attribute-item";
import { useAttrTranslations } from "./use-attr-translations";

interface AttributeGroupCardProps {
  group: AttributeGroup;
  isExpanded: boolean;
  onToggle: () => void;
  disabled?: boolean;
  modifiedAttributes: Map<string, AttributeItemValue>;
  getCurrentValue: (
    metadata: AttributeMetadata,
    existingValue: LocationAttribute | null,
  ) => AttributeItemValue;
  isAttributeConfigured: (
    metadata: AttributeMetadata,
    currentValue: AttributeItemValue,
  ) => boolean;
  onAttributeChange: (
    attributeId: string,
    valueType: "BOOL" | "ENUM" | "REPEATED_ENUM" | "URL",
    value: AttributeItemValue,
  ) => void;
}

export function AttributeGroupCard({
  group,
  isExpanded,
  onToggle,
  disabled = false,
  modifiedAttributes,
  getCurrentValue,
  isAttributeConfigured,
  onAttributeChange,
}: AttributeGroupCardProps): React.JSX.Element {
  const t = useAttrTranslations();

  // Classify group based on the attribute IDs it contains
  const category = classifyGroup(group);
  const { icon: Icon, colorClass } = getGroupCategoryVisuals(category);

  // Calculate configuration count using the current active value
  const setCount = group.attributes.filter(({ metadata, value }) => {
    const curVal = getCurrentValue(metadata, value);
    return isAttributeConfigured(metadata, curVal);
  }).length;

  const modifiedCount = group.attributes.filter(({ metadata }) =>
    modifiedAttributes.has(metadata.attributeId),
  ).length;

  const totalAttributes = group.attributes.length;
  const progressPercent =
    totalAttributes > 0 ? Math.round((setCount / totalAttributes) * 100) : 0;

  return (
    <Card size="compact" className="overflow-hidden p-0">
      {/* Header button */}
      <Button
        type="button"
        variant="ghost"
        size="auto"
        onClick={onToggle}
        className="w-full justify-between whitespace-normal rounded-lg text-start font-normal flex items-center p-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className={cn("p-2.5 rounded-xl shrink-0", colorClass)}>
            <Icon className="size-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-ui-12 truncate">
              {group.groupName}
            </h3>
            <p className="text-xs text-ui-6 mt-0.5">
              <span>
                {t("configured_count", {
                  set: setCount,
                  total: totalAttributes,
                })}
              </span>
              {modifiedCount > 0 && (
                <span className="text-primary font-medium ms-2">
                  {t("n_changed", { count: modifiedCount })}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 ms-2">
          {/* Progress Indicator */}
          <div className="hidden sm:flex items-center gap-2">
            <div className="w-24 h-1.5 bg-ui-3 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-xs text-ui-6 w-9 text-end">
              {progressPercent}%
            </span>
          </div>

          <ChevronDown
            className={cn(
              "size-5 text-ui-7 transition-transform duration-200",
              isExpanded && "rotate-180",
            )}
          />
        </div>
      </Button>

      {/* Group Attributes Body */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-2.5 border-t border-border/40 pt-3">
          {group.attributes.map(({ metadata, value }) => {
            const curVal = getCurrentValue(metadata, value);
            const isSet = isAttributeConfigured(metadata, curVal);
            const isModified = modifiedAttributes.has(metadata.attributeId);

            return (
              <AttributeItem
                key={metadata.attributeId}
                metadata={metadata}
                value={curVal}
                isSet={isSet}
                isModified={isModified}
                disabled={disabled}
                onChange={(newValue) =>
                  onAttributeChange(
                    metadata.attributeId,
                    metadata.valueType,
                    newValue,
                  )
                }
              />
            );
          })}
        </div>
      )}
    </Card>
  );
}
