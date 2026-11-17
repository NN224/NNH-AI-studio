"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { IconChip } from "@/components/ui/icon-chip";
import { Card } from "@/components/ui/card";
import type {
  AttributeGroup,
  AttributeMetadata,
  LocationAttribute,
  AttributeItemValue,
} from "./types";
import { classifyGroup, getGroupCategoryIcon } from "./utils";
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
  const Icon = getGroupCategoryIcon(classifyGroup(group));

  const setCount = group.attributes.filter(({ metadata, value }) =>
    isAttributeConfigured(metadata, getCurrentValue(metadata, value)),
  ).length;

  const modifiedCount = group.attributes.filter(({ metadata }) =>
    modifiedAttributes.has(metadata.attributeId),
  ).length;

  const totalAttributes = group.attributes.length;
  const progressPercent =
    totalAttributes > 0 ? Math.round((setCount / totalAttributes) * 100) : 0;

  return (
    <Card size="compact" className="overflow-hidden p-0">
      <Button
        type="button"
        variant="ghost"
        size="auto"
        onClick={onToggle}
        aria-expanded={isExpanded}
        className="flex w-full items-center justify-between whitespace-normal p-4 text-start font-normal"
      >
        <div className="flex min-w-0 items-center gap-3">
          <IconChip icon={Icon} tone="brand" />
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-foreground">
              {group.groupName}
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              <span>
                {t("configured_count", {
                  set: setCount,
                  total: totalAttributes,
                })}
              </span>
              {modifiedCount > 0 && (
                <span className="ms-2 font-medium text-foreground">
                  {t("n_changed", { count: modifiedCount })}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="ms-2 flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ui-3">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  progressPercent >= 100 ? "bg-success-bg" : "bg-primary",
                )}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="w-9 text-end text-xs text-muted-foreground tabular-nums">
              {progressPercent}%
            </span>
          </div>

          <ChevronDown
            className={cn(
              "size-5 text-muted-foreground transition-transform duration-200",
              isExpanded && "rotate-180",
            )}
          />
        </div>
      </Button>

      {isExpanded && (
        <div className="divide-y divide-border/60 border-t border-border/60 px-4 pb-1">
          {group.attributes.map(({ metadata, value }) => {
            const curVal = getCurrentValue(metadata, value);
            return (
              <AttributeItem
                key={metadata.attributeId}
                metadata={metadata}
                value={curVal}
                isSet={isAttributeConfigured(metadata, curVal)}
                isModified={modifiedAttributes.has(metadata.attributeId)}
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
