"use client";

import { useState } from "react";
import { CheckCircle2, ChevronDown, Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { AttributeMetadata, AttributeItemValue } from "./types";
import { getAttributeDisplayName } from "./utils";
import { useAttrTranslations } from "./use-attr-translations";

interface AttributeItemProps {
  metadata: AttributeMetadata;
  value: AttributeItemValue;
  isSet: boolean;
  isModified: boolean;
  disabled?: boolean;
  onChange: (value: AttributeItemValue) => void;
}

const hasValue = (opt: { value: unknown }): boolean =>
  opt.value !== null && opt.value !== undefined && String(opt.value) !== "";

/** One attribute row: a borderless line in the group's divided list. */
export function AttributeItem({
  metadata,
  value,
  isSet,
  isModified,
  disabled = false,
  onChange,
}: AttributeItemProps): React.JSX.Element {
  const t = useAttrTranslations();
  const [showOptions, setShowOptions] = useState(false);
  const displayName = getAttributeDisplayName(metadata);
  const options = metadata.valueMetadata?.filter(hasValue) ?? [];
  const selectedList = Array.isArray(value) ? value : [];

  return (
    <div className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {isSet || isModified ? (
          <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
        ) : (
          <div className="h-5 w-5 shrink-0 rounded-full border-2 border-dashed border-ui-4" />
        )}

        <p
          className={cn(
            "min-w-0 flex-1 truncate text-sm font-medium",
            isSet || isModified ? "text-foreground" : "text-muted-foreground",
          )}
          title={displayName}
        >
          {displayName}
        </p>

        {isModified && (
          <Badge variant="outline" className="shrink-0">
            {t("changed")}
          </Badge>
        )}
      </div>

      <div className="w-full shrink-0 sm:w-auto">
        {metadata.valueType === "BOOL" && (
          <div
            role="group"
            aria-label={displayName}
            className="flex w-full gap-1 sm:w-auto"
          >
            {(
              [
                { label: t("yes"), next: true },
                { label: t("no"), next: false },
                { label: t("not_set"), next: null },
              ] as const
            ).map((choice) => (
              <Button
                key={choice.label}
                type="button"
                variant="outline"
                size="xs"
                disabled={disabled}
                onClick={() => onChange(choice.next)}
                aria-pressed={value === choice.next}
                className="flex-1 sm:flex-initial"
              >
                {choice.label}
              </Button>
            ))}
          </div>
        )}

        {metadata.valueType === "ENUM" && (
          <Select
            disabled={disabled}
            value={
              typeof value === "string" && value !== "" ? value : "__not_set__"
            }
            onValueChange={(val) => {
              onChange(val === "__not_set__" ? "" : val);
            }}
          >
            <SelectTrigger
              aria-label={displayName}
              className="h-9 w-full text-sm sm:w-[180px]"
            >
              <SelectValue placeholder={t("select")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__not_set__">{t("not_set")}</SelectItem>
              {options.map((opt) => (
                <SelectItem key={String(opt.value)} value={String(opt.value)}>
                  {opt.displayName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {metadata.valueType === "REPEATED_ENUM" && (
          <Popover open={showOptions} onOpenChange={setShowOptions}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                disabled={disabled}
                aria-label={displayName}
                className="h-9 w-full justify-between sm:w-auto"
              >
                <span className="tabular-nums">
                  {t("n_selected", { count: selectedList.length })}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-2" align="end">
              <div className="max-h-64 space-y-1 overflow-y-auto">
                {options.map((opt) => {
                  const optValue = String(opt.value);
                  const isSelected = selectedList.includes(optValue);
                  return (
                    <Button
                      key={optValue}
                      type="button"
                      variant="ghost"
                      size="auto"
                      aria-pressed={isSelected}
                      onClick={() =>
                        onChange(
                          isSelected
                            ? selectedList.filter((v) => v !== optValue)
                            : [...selectedList, optValue],
                        )
                      }
                      className="w-full justify-start gap-3 whitespace-normal px-3 py-2 text-start font-normal"
                    >
                      {isSelected ? (
                        <Check className="h-4 w-4 shrink-0 text-success" />
                      ) : (
                        <div className="h-4 w-4 shrink-0" />
                      )}
                      <span className="truncate">{opt.displayName}</span>
                    </Button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>
        )}

        {metadata.valueType === "URL" && (
          <Input
            type="url"
            id={`attribute-${metadata.attributeId}`}
            disabled={disabled}
            aria-label={displayName}
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={t("enter_url")}
            className="h-9 w-full text-sm sm:w-[220px]"
          />
        )}
      </div>
    </div>
  );
}
