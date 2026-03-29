"use client";

import * as React from "react";
import { format, subDays } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import { Calendar as CalendarIcon } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// ============================================================================
// Types
// ============================================================================

export interface DateRangePickerProps {
  /** The selected date range */
  value?: DateRange;
  /** Callback when date range changes */
  onChange?: (range: DateRange | undefined) => void;
  /** Placeholder text when no date is selected */
  placeholder?: string;
  /** Whether the picker is disabled */
  disabled?: boolean;
  /** Additional className for the trigger button */
  className?: string;
}

// ============================================================================
// Quick Select Presets
// ============================================================================

interface QuickSelectPreset {
  labelKey: string;
  days: number;
  getValue: () => DateRange;
}

const getQuickSelectPresets = (): QuickSelectPreset[] => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return [
    {
      labelKey: "yesterday",
      days: 1,
      getValue: () => ({
        from: subDays(today, 1),
        to: subDays(today, 1),
      }),
    },
    {
      labelKey: "last_7_days",
      days: 7,
      getValue: () => ({
        from: subDays(today, 6),
        to: today,
      }),
    },
    {
      labelKey: "last_14_days",
      days: 14,
      getValue: () => ({
        from: subDays(today, 13),
        to: today,
      }),
    },
    {
      labelKey: "last_30_days",
      days: 30,
      getValue: () => ({
        from: subDays(today, 29),
        to: today,
      }),
    },
    {
      labelKey: "last_90_days",
      days: 90,
      getValue: () => ({
        from: subDays(today, 89),
        to: today,
      }),
    },
  ];
};

/**
 * Detect which preset matches the current value
 */
function detectActivePreset(value: DateRange | undefined): number | null {
  if (!value?.from || !value?.to) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const toDate = new Date(value.to);
  toDate.setHours(0, 0, 0, 0);

  const fromDate = new Date(value.from);
  fromDate.setHours(0, 0, 0, 0);

  // Check if it's yesterday
  const yesterday = subDays(today, 1);
  if (
    fromDate.getTime() === yesterday.getTime() &&
    toDate.getTime() === yesterday.getTime()
  ) {
    return 1;
  }

  // Check if end date is today
  if (toDate.getTime() !== today.getTime()) return null;

  const daysDiff =
    Math.round((today.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24)) +
    1;

  if (daysDiff === 7) return 7;
  if (daysDiff === 14) return 14;
  if (daysDiff === 30) return 30;
  if (daysDiff === 90) return 90;

  return null;
}

// ============================================================================
// Component
// ============================================================================

export function DateRangePicker({
  value,
  onChange,
  placeholder,
  disabled = false,
  className,
}: DateRangePickerProps): React.JSX.Element {
  const t = useTranslations("insights");
  const locale = useLocale();
  const dateLocale = locale === "ar" ? ar : enUS;

  const [isOpen, setIsOpen] = React.useState(false);

  const quickPresets = getQuickSelectPresets();
  const activePreset = detectActivePreset(value);

  // Format the display text
  const displayText = React.useMemo(() => {
    if (value?.from === undefined) {
      return placeholder ?? t("select_date_range");
    }

    // Check if matches a preset and show that label
    if (activePreset === 1) return t("yesterday");
    if (activePreset === 7) return t("last_7_days");
    if (activePreset === 14) return t("last_14_days");
    if (activePreset === 30) return t("last_30_days");
    if (activePreset === 90) return t("last_90_days");

    // Fallback to date range format
    if (value.to === undefined) {
      return format(value.from, "PPP", { locale: dateLocale });
    }

    return `${format(value.from, "PP", { locale: dateLocale })} - ${format(value.to, "PP", { locale: dateLocale })}`;
  }, [value, activePreset, placeholder, t, dateLocale]);

  // Handle preset selection
  const handlePresetSelect = (preset: QuickSelectPreset): void => {
    const range = preset.getValue();
    onChange?.(range);
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          className={cn(
            "w-auto justify-start text-left font-normal",
            value === undefined && "text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon className="h-4 w-4 shrink-0" />
          <span className="truncate">{displayText}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="start">
        <div className="flex flex-col gap-1">
          {quickPresets.map((preset) => (
            <Button
              key={preset.labelKey}
              variant={activePreset === preset.days ? "secondary" : "ghost"}
              size="sm"
              className="w-full justify-start"
              onClick={() => handlePresetSelect(preset)}
            >
              {t(preset.labelKey)}
            </Button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
