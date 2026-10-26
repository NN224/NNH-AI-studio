"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useLocale, useTranslations } from "next-intl";
import { DAYS, TEMPLATES } from "./hours-constants";
import {
  internalToSpecialHours,
  periodsToSchedule,
  scheduleToPeriods,
  specialHoursToInternal,
  type DaySchedule,
  type SpecialDay,
} from "./hours-helpers";
import type { ProfileData } from "../../hooks/use-profile-data";

export function useHoursState(
  data: ProfileData,
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>,
  startEditing = false,
) {
  const t = useTranslations("profile");
  const locale = useLocale();
  const [isEditing, setIsEditing] = useState(startEditing);
  const [schedule, setSchedule] = useState<Record<string, DaySchedule>>(() =>
    periodsToSchedule(data.regularHours?.periods),
  );

  const weekdayFormatter = useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: "short" }),
    [locale],
  );

  const getDayShortName = (dayValue: string): string => {
    const dayIndices: Record<string, number> = {
      MONDAY: 1,
      TUESDAY: 2,
      WEDNESDAY: 3,
      THURSDAY: 4,
      FRIDAY: 5,
      SATURDAY: 6,
      SUNDAY: 7,
    };
    const dayNum = dayIndices[dayValue] ?? 1;
    return weekdayFormatter.format(new Date(2024, 0, dayNum));
  };
  const [specialDays, setSpecialDays] = useState<SpecialDay[]>(() =>
    specialHoursToInternal(data.specialHours),
  );
  const [specialHoursOpen, setSpecialHoursOpen] = useState(false);

  // Reset when data changes or editing starts
  useEffect((): void => {
    if (isEditing) {
      setSchedule(periodsToSchedule(data.regularHours?.periods));
      setSpecialDays(specialHoursToInternal(data.specialHours));
    }
  }, [isEditing, data.regularHours, data.specialHours]);

  // Schedule operations
  const toggleDay = (dayValue: string): void => {
    setSchedule((prev) => ({
      ...prev,
      [dayValue]: {
        isOpen: !prev[dayValue].isOpen,
        periods: prev[dayValue].isOpen
          ? []
          : [{ open: "09:00", close: "17:00" }],
      },
    }));
  };

  const updatePeriod = (
    dayValue: string,
    periodIndex: number,
    field: "open" | "close",
    value: string,
  ): void => {
    setSchedule((prev) => ({
      ...prev,
      [dayValue]: {
        ...prev[dayValue],
        periods: prev[dayValue].periods.map((p, i) =>
          i === periodIndex ? { ...p, [field]: value } : p,
        ),
      },
    }));
  };

  const addPeriod = (dayValue: string): void => {
    setSchedule((prev) => ({
      ...prev,
      [dayValue]: {
        ...prev[dayValue],
        periods: [...prev[dayValue].periods, { open: "12:00", close: "18:00" }],
      },
    }));
  };

  const removePeriod = (dayValue: string, periodIndex: number): void => {
    setSchedule((prev) => {
      const newPeriods = prev[dayValue].periods.filter(
        (_, i) => i !== periodIndex,
      );
      return {
        ...prev,
        [dayValue]: { isOpen: newPeriods.length > 0, periods: newPeriods },
      };
    });
  };

  const copyToAllDays = (sourceDayValue: string): void => {
    const source = schedule[sourceDayValue];
    if (!source.isOpen) return;
    setSchedule((prev) => {
      const newSchedule = { ...prev };
      DAYS.forEach((day) => {
        if (day.value !== sourceDayValue) {
          newSchedule[day.value] = {
            isOpen: true,
            periods: source.periods.map((p) => ({ ...p })),
          };
        }
      });
      return newSchedule;
    });
    toast.success(t("hours_copied_to_all"));
  };

  const applyTemplate = (template: (typeof TEMPLATES)[0]): void => {
    setSchedule(template.schedule);
    toast.success(t("template_applied", { name: template.name }));
  };

  // Special hours operations
  const addSpecialDay = (): void => {
    const today = new Date().toISOString().split("T")[0];
    setSpecialDays((prev) => [
      ...prev,
      {
        id: `special-${Date.now()}`,
        date: today,
        isClosed: false,
        openTime: "09:00",
        closeTime: "17:00",
      },
    ]);
  };

  const removeSpecialDay = (id: string): void => {
    setSpecialDays((prev) => prev.filter((d) => d.id !== id));
  };

  const updateSpecialDay = (id: string, updates: Partial<SpecialDay>): void => {
    setSpecialDays((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    );
  };

  // Save
  const handleSave = async (): Promise<void> => {
    const periods = scheduleToPeriods(schedule);
    const special = internalToSpecialHours(specialDays);
    const success = await onUpdate({
      regularHours:
        Array.isArray(periods) && periods.length > 0 ? { periods } : null,
      specialHours:
        Array.isArray(special) && special.length > 0 ? special : null,
    });
    if (success) {
      setIsEditing(false);
    }
  };

  // Cancel
  const handleCancel = (): void => {
    setSchedule(periodsToSchedule(data.regularHours?.periods));
    setSpecialDays(specialHoursToInternal(data.specialHours));
    setIsEditing(false);
  };

  return {
    isEditing,
    setIsEditing,
    schedule,
    specialDays,
    specialHoursOpen,
    setSpecialHoursOpen,
    getDayShortName,
    toggleDay,
    updatePeriod,
    addPeriod,
    removePeriod,
    copyToAllDays,
    applyTemplate,
    addSpecialDay,
    removeSpecialDay,
    updateSpecialDay,
    handleSave,
    handleCancel,
  };
}
