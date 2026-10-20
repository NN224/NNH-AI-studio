"use client";

import { useState } from "react";
import { CheckCircle2, ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  CustomSelectContent,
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

  return (
    <div
      className={cn(
        "flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border transition-all",
        isModified
          ? "border-primary/40 bg-primary/5"
          : isSet
            ? "border-emerald-500/20 bg-emerald-500/5"
            : "border-border bg-zinc-900/30 hover:border-zinc-700/60",
      )}
    >
      {/* Top / Left: Status Indicator & Attribute Name */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {isSet || isModified ? (
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          </div>
        ) : (
          <div className="h-6 w-6 shrink-0 rounded-full border-2 border-dashed border-zinc-700" />
        )}

        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "text-sm font-medium truncate",
              isSet || isModified ? "text-white" : "text-zinc-400",
            )}
            title={displayName}
          >
            {displayName}
          </p>
        </div>

        {isModified && (
          <Badge className="bg-primary/20 text-primary border-0 text-[10px] shrink-0">
            {t("changed")}
          </Badge>
        )}
      </div>

      {/* Bottom / Right: Tri-state / Select / Popover / URL Control (stacks on mobile) */}
      <div className="shrink-0 w-full sm:w-auto">
        {/* BOOL: Tri-state segmented control (Yes / No / Not set) */}
        {metadata.valueType === "BOOL" && (
          <div className="inline-flex rounded-lg bg-zinc-800/80 p-0.5 border border-border text-xs w-full sm:w-auto">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(true)}
              className={cn(
                "flex-1 sm:flex-initial px-3 py-1.5 rounded-md font-medium transition-all",
                value === true
                  ? "bg-emerald-500 text-black shadow-sm font-semibold"
                  : "text-zinc-400 hover:text-white disabled:opacity-50",
              )}
            >
              {t("yes")}
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(false)}
              className={cn(
                "flex-1 sm:flex-initial px-3 py-1.5 rounded-md font-medium transition-all",
                value === false
                  ? "bg-red-500 text-white shadow-sm font-semibold"
                  : "text-zinc-400 hover:text-white disabled:opacity-50",
              )}
            >
              {t("no")}
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange(null)}
              className={cn(
                "flex-1 sm:flex-initial px-3 py-1.5 rounded-md font-medium transition-all",
                value === null
                  ? "bg-zinc-700 text-white shadow-sm"
                  : "text-zinc-400 hover:text-white disabled:opacity-50",
              )}
            >
              {t("not_set")}
            </button>
          </div>
        )}

        {/* ENUM: Select with Not set option */}
        {metadata.valueType === "ENUM" && (
          <Select
            disabled={disabled}
            value={typeof value === "string" && value !== "" ? value : "__not_set__"}
            onValueChange={(val) => {
              onChange(val === "__not_set__" ? "" : val);
            }}
          >
            <SelectTrigger className="w-full sm:w-[180px] h-9 bg-zinc-800/60 border-zinc-700 text-sm">
              <SelectValue placeholder={t("select")} />
            </SelectTrigger>
            <CustomSelectContent className="bg-zinc-900 border-zinc-700">
              <SelectItem value="__not_set__">{t("not_set")}</SelectItem>
              {metadata.valueMetadata
                ?.filter(
                  (opt) =>
                    opt.value !== null &&
                    opt.value !== undefined &&
                    String(opt.value) !== "",
                )
                .map((opt) => (
                  <SelectItem key={String(opt.value)} value={String(opt.value)}>
                    {opt.displayName}
                  </SelectItem>
                ))}
            </CustomSelectContent>
          </Select>
        )}

        {/* REPEATED_ENUM: Multi-select popover */}
        {metadata.valueType === "REPEATED_ENUM" && (
          <Popover open={showOptions} onOpenChange={setShowOptions}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                disabled={disabled}
                className="w-full sm:w-auto h-9 border-zinc-700 bg-zinc-800/60 gap-2 justify-between"
              >
                <span>
                  {t("n_selected", {
                    count: Array.isArray(value) ? value.length : 0,
                  })}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="w-72 p-2 bg-zinc-900 border-zinc-700"
              align="end"
            >
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {metadata.valueMetadata
                  ?.filter(
                    (opt) =>
                      opt.value !== null &&
                      opt.value !== undefined &&
                      String(opt.value) !== "",
                  )
                  .map((opt) => {
                    const optValue = String(opt.value);
                    const selectedList = Array.isArray(value) ? value : [];
                    const isSelected = selectedList.includes(optValue);
                    return (
                      <button
                        key={optValue}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            onChange(selectedList.filter((v) => v !== optValue));
                          } else {
                            onChange([...selectedList, optValue]);
                          }
                        }}
                        className={cn(
                          "w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-start transition-colors",
                          isSelected
                            ? "bg-emerald-500/20 text-emerald-300 font-medium"
                            : "text-zinc-400 hover:bg-zinc-800",
                        )}
                      >
                        {isSelected ? (
                          <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <div className="w-4 h-4 shrink-0" />
                        )}
                        <span className="truncate">{opt.displayName}</span>
                      </button>
                    );
                  })}
              </div>
            </PopoverContent>
          </Popover>
        )}

        {/* URL: Input field */}
        {metadata.valueType === "URL" && (
          <Input
            type="url"
            disabled={disabled}
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={t("enter_url")}
            className="w-full sm:w-[220px] h-9 bg-zinc-800/60 border-zinc-700 text-sm"
          />
        )}
      </div>
    </div>
  );
}
