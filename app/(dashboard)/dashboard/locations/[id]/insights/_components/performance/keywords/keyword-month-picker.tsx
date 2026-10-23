"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-month-picker.tsx
// Localized month selector for search keywords

import { useMemo } from "react";
import { getBcp47Locale } from "@/lib/i18n/locale";
import type { MonthOption } from "./types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Radix Select items cannot use an empty value, so "previous month" gets a key of its own.
const PREVIOUS_MONTH = "previous";

interface KeywordMonthPickerProps {
  selectedMonth: { year: number; month: number } | null;
  onChange: (month: { year: number; month: number } | null) => void;
  locale: string;
  t: (key: string) => string;
}

/**
 * Get month options for the selector with localized labels
 */
function getMonthOptions(locale: string): MonthOption[] {
  const options: MonthOption[] = [];
  const now = new Date();
  const bcp47Locale = getBcp47Locale(locale);

  // Last 6 months (excluding current month which usually has incomplete data)
  for (let i = 1; i <= 6; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    options.push({
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      label: date.toLocaleDateString(bcp47Locale, {
        month: "long",
        year: "numeric",
      }),
    });
  }

  return options;
}

export function KeywordMonthPicker({
  selectedMonth,
  onChange,
  locale,
  t,
}: KeywordMonthPickerProps): React.JSX.Element {
  const monthOptions = useMemo(() => getMonthOptions(locale), [locale]);

  return (
    <Select
      value={
        selectedMonth !== null
          ? `${selectedMonth.year}-${selectedMonth.month}`
          : PREVIOUS_MONTH
      }
      onValueChange={(value) => {
        if (value !== PREVIOUS_MONTH) {
          const [year, month] = value.split("-").map(Number);
          onChange({ year, month });
        } else {
          onChange(null);
        }
      }}
    >
      <SelectTrigger className="h-8 w-auto" aria-label={t("select_month")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={PREVIOUS_MONTH}>{t("previous_month")}</SelectItem>
        {monthOptions.map((opt) => (
          <SelectItem
            key={`${opt.year}-${opt.month}`}
            value={`${opt.year}-${opt.month}`}
          >
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
