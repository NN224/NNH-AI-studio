"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/keyword-month-picker.tsx
// Localized month selector for search keywords

import { useMemo } from "react";
import { getBcp47Locale } from "@/lib/i18n/locale";
import type { MonthOption } from "./types";

interface KeywordMonthPickerProps {
  selectedMonth: { year: number; month: number } | null;
  onChange: (month: { year: number; month: number } | null) => void;
  locale: string;
  t: (key: string) => string;
}

/**
 * Format month string (e.g., "2024-01") to localized display
 */
export function formatMonth(monthStr: string, locale: string): string {
  const [year, month] = monthStr.split("-").map(Number);
  const date = new Date(year, month - 1, 1);
  const bcp47Locale = getBcp47Locale(locale);

  return date.toLocaleDateString(bcp47Locale, {
    month: "long",
    year: "numeric",
  });
}

/**
 * Get month options for the selector with localized labels
 */
export function getMonthOptions(locale: string): MonthOption[] {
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
    <select
      className="text-sm bg-zinc-800 border border-zinc-700 rounded-lg ps-3 pe-8 py-1.5 text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      aria-label={t("select_month")}
      value={
        selectedMonth !== null
          ? `${selectedMonth.year}-${selectedMonth.month}`
          : ""
      }
      onChange={(e) => {
        if (e.target.value !== "") {
          const [year, month] = e.target.value.split("-").map(Number);
          onChange({ year, month });
        } else {
          onChange(null);
        }
      }}
    >
      <option value="">{t("previous_month")}</option>
      {monthOptions.map((opt) => (
        <option
          key={`${opt.year}-${opt.month}`}
          value={`${opt.year}-${opt.month}`}
        >
          {opt.label}
        </option>
      ))}
    </select>
  );
}
