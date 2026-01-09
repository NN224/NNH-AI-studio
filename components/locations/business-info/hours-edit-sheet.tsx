"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import {
  Clock,
  Loader2,
  Save,
  Plus,
  Trash2,
  Copy,
  CalendarDays,
  Lightbulb,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  X,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

// Days of the week - translation keys
const DAYS = [
  { value: "MONDAY", labelKey: "day_mon" },
  { value: "TUESDAY", labelKey: "day_tue" },
  { value: "WEDNESDAY", labelKey: "day_wed" },
  { value: "THURSDAY", labelKey: "day_thu" },
  { value: "FRIDAY", labelKey: "day_fri" },
  { value: "SATURDAY", labelKey: "day_sat" },
  { value: "SUNDAY", labelKey: "day_sun" },
];

// Generate time options (00:00 to 23:30 in 30-min intervals)
const TIME_OPTIONS = Array.from({ length: 48 }, (_, i) => {
  const hours = Math.floor(i / 2);
  const minutes = i % 2 === 0 ? 0 : 30;
  return {
    value: `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`,
    label: `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`,
  };
});

// Add 24:00 for closing time
const CLOSE_TIME_OPTIONS = [
  ...TIME_OPTIONS,
  { value: "24:00", label: "24:00" },
];

// Templates - with translation keys
const TEMPLATES = [
  {
    nameKey: "template_standard",
    descKey: "template_standard_desc",
    schedule: {
      MONDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      TUESDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      WEDNESDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      THURSDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      FRIDAY: { isOpen: true, periods: [{ open: "09:00", close: "17:00" }] },
      SATURDAY: { isOpen: false, periods: [] },
      SUNDAY: { isOpen: false, periods: [] },
    },
  },
  {
    nameKey: "template_extended",
    descKey: "template_extended_desc",
    schedule: {
      MONDAY: { isOpen: true, periods: [{ open: "08:00", close: "21:00" }] },
      TUESDAY: { isOpen: true, periods: [{ open: "08:00", close: "21:00" }] },
      WEDNESDAY: { isOpen: true, periods: [{ open: "08:00", close: "21:00" }] },
      THURSDAY: { isOpen: true, periods: [{ open: "08:00", close: "21:00" }] },
      FRIDAY: { isOpen: true, periods: [{ open: "08:00", close: "21:00" }] },
      SATURDAY: { isOpen: true, periods: [{ open: "08:00", close: "21:00" }] },
      SUNDAY: { isOpen: false, periods: [] },
    },
  },
  {
    nameKey: "template_247",
    descKey: "template_247_desc",
    schedule: {
      MONDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      TUESDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      WEDNESDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      THURSDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      FRIDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      SATURDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
      SUNDAY: { isOpen: true, periods: [{ open: "00:00", close: "24:00" }] },
    },
  },
  {
    nameKey: "template_restaurant",
    descKey: "template_restaurant_desc",
    schedule: {
      MONDAY: {
        isOpen: true,
        periods: [
          { open: "11:00", close: "15:00" },
          { open: "18:00", close: "23:00" },
        ],
      },
      TUESDAY: {
        isOpen: true,
        periods: [
          { open: "11:00", close: "15:00" },
          { open: "18:00", close: "23:00" },
        ],
      },
      WEDNESDAY: {
        isOpen: true,
        periods: [
          { open: "11:00", close: "15:00" },
          { open: "18:00", close: "23:00" },
        ],
      },
      THURSDAY: {
        isOpen: true,
        periods: [
          { open: "11:00", close: "15:00" },
          { open: "18:00", close: "23:00" },
        ],
      },
      FRIDAY: {
        isOpen: true,
        periods: [
          { open: "11:00", close: "15:00" },
          { open: "18:00", close: "24:00" },
        ],
      },
      SATURDAY: {
        isOpen: true,
        periods: [
          { open: "11:00", close: "15:00" },
          { open: "18:00", close: "24:00" },
        ],
      },
      SUNDAY: { isOpen: false, periods: [] },
    },
  },
];

// Tips for hours - translation keys
const hoursTipsKeys = {
  best: ["hours_tip_accurate", "hours_tip_special"],
  risks: ["hours_tip_inaccurate"],
};

// Types
interface HoursPeriod {
  openDay?: string | null;
  openTime?: { hours?: number; minutes?: number } | null;
  closeDay?: string | null;
  closeTime?: { hours?: number; minutes?: number } | null;
}

interface RegularHours {
  periods?: HoursPeriod[] | null;
}

interface SpecialHourPeriod {
  startDate: { year: number; month: number; day: number };
  endDate?: { year: number; month: number; day: number };
  isClosed?: boolean;
  openTime?: { hours?: number; minutes?: number };
  closeTime?: { hours?: number; minutes?: number };
}

interface DaySchedule {
  isOpen: boolean;
  periods: Array<{ open: string; close: string }>;
}

interface SpecialDay {
  id: string;
  date: string;
  label: string;
  isClosed: boolean;
  openTime: string;
  closeTime: string;
}

interface HoursEditSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hours: RegularHours | null;
  specialHours?: SpecialHourPeriod[] | null;
  onSave: (
    hours: RegularHours | null,
    specialHours?: SpecialHourPeriod[] | null,
  ) => Promise<void>;
  isSaving?: boolean;
}

// Tips Bubble Component
function TipsBubble({
  tipKeys,
  t,
}: {
  tipKeys: { best: string[]; risks: string[] };
  t: (key: string) => string;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="p-1 rounded-full hover:bg-amber-500/10 transition-colors group"
        >
          <Lightbulb className="h-3.5 w-3.5 text-amber-500 group-hover:text-amber-400" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="left"
        align="start"
        sideOffset={10}
        className="w-64 p-3 bg-zinc-900 border-zinc-700 shadow-xl"
      >
        <div className="space-y-2">
          <div className="space-y-1">
            <p className="text-[10px] font-semibold text-emerald-400 uppercase">
              {t("best_practices")}
            </p>
            {tipKeys.best.map((tipKey, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3 w-3 text-emerald-400 mt-0.5 shrink-0" />
                <p className="text-xs text-zinc-300">{t(tipKey)}</p>
              </div>
            ))}
          </div>
          <div className="space-y-1">
            <p className="text-[10px] font-semibold text-amber-400 uppercase">
              {t("avoid")}
            </p>
            {tipKeys.risks.map((tipKey, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <AlertTriangle className="h-3 w-3 text-amber-400 mt-0.5 shrink-0" />
                <p className="text-xs text-zinc-300">{t(tipKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Time selector component
function TimeSelect({
  value,
  onChange,
  options,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  options: typeof TIME_OPTIONS;
  disabled?: boolean;
}) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger className="w-[85px] h-8 bg-zinc-800/50 border-zinc-700 text-white text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-[200px] bg-zinc-900 border-zinc-700">
        {options.map((opt) => (
          <SelectItem
            key={opt.value}
            value={opt.value}
            className="text-zinc-300 text-xs"
          >
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// Convert periods to schedule format
function periodsToSchedule(
  periods?: HoursPeriod[] | null,
): Record<string, DaySchedule> {
  const schedule: Record<string, DaySchedule> = {};

  DAYS.forEach((day) => {
    schedule[day.value] = { isOpen: false, periods: [] };
  });

  if (!periods || !Array.isArray(periods)) return schedule;

  periods.forEach((period) => {
    if (!period) return;
    const day = period.openDay;
    if (day && schedule[day]) {
      schedule[day].isOpen = true;
      const openH = period.openTime?.hours ?? 0;
      const openM = period.openTime?.minutes ?? 0;
      const closeH = period.closeTime?.hours ?? 24;
      const closeM = period.closeTime?.minutes ?? 0;

      schedule[day].periods.push({
        open: `${openH.toString().padStart(2, "0")}:${openM.toString().padStart(2, "0")}`,
        close: `${closeH.toString().padStart(2, "0")}:${closeM.toString().padStart(2, "0")}`,
      });
    }
  });

  return schedule;
}

// Convert schedule back to periods
function scheduleToPeriods(
  schedule: Record<string, DaySchedule>,
): HoursPeriod[] {
  const periods: HoursPeriod[] = [];

  DAYS.forEach((day) => {
    const daySchedule = schedule[day.value];
    if (daySchedule.isOpen && daySchedule.periods.length > 0) {
      daySchedule.periods.forEach((period) => {
        const [openH, openM] = period.open.split(":").map(Number);
        const [closeH, closeM] = period.close.split(":").map(Number);

        periods.push({
          openDay: day.value,
          openTime: { hours: openH, minutes: openM },
          closeDay: day.value,
          closeTime: { hours: closeH, minutes: closeM },
        });
      });
    }
  });

  return periods;
}

// Convert special hours to internal format
function specialHoursToInternal(
  specialHours?: SpecialHourPeriod[] | null,
): SpecialDay[] {
  if (!specialHours || !Array.isArray(specialHours)) return [];

  return specialHours.map((sh, index) => {
    const date = `${sh.startDate.year}-${sh.startDate.month.toString().padStart(2, "0")}-${sh.startDate.day.toString().padStart(2, "0")}`;
    const openH = sh.openTime?.hours ?? 9;
    const openM = sh.openTime?.minutes ?? 0;
    const closeH = sh.closeTime?.hours ?? 17;
    const closeM = sh.closeTime?.minutes ?? 0;

    return {
      id: `special-${index}`,
      date,
      label: "",
      isClosed: sh.isClosed ?? false,
      openTime: `${openH.toString().padStart(2, "0")}:${openM.toString().padStart(2, "0")}`,
      closeTime: `${closeH.toString().padStart(2, "0")}:${closeM.toString().padStart(2, "0")}`,
    };
  });
}

// Convert internal format back to API format
function internalToSpecialHours(
  specialDays: SpecialDay[],
): SpecialHourPeriod[] {
  return specialDays.map((sd) => {
    const [year, month, day] = sd.date.split("-").map(Number);
    const [openH, openM] = sd.openTime.split(":").map(Number);
    const [closeH, closeM] = sd.closeTime.split(":").map(Number);

    return {
      startDate: { year, month, day },
      endDate: { year, month, day }, // Required by Google API
      isClosed: sd.isClosed,
      openTime: sd.isClosed ? undefined : { hours: openH, minutes: openM },
      closeTime: sd.isClosed ? undefined : { hours: closeH, minutes: closeM },
    };
  });
}

export function HoursEditSheet({
  open,
  onOpenChange,
  hours,
  specialHours,
  onSave,
  isSaving = false,
}: HoursEditSheetProps) {
  const t = useTranslations("businessInfo");
  const [schedule, setSchedule] = useState<Record<string, DaySchedule>>(() =>
    periodsToSchedule(hours?.periods),
  );
  const [localSpecialDays, setLocalSpecialDays] = useState<SpecialDay[]>(() =>
    specialHoursToInternal(specialHours),
  );
  const [specialHoursOpen, setSpecialHoursOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  // Reset when sheet opens
  useEffect(() => {
    if (open) {
      setSchedule(periodsToSchedule(hours?.periods));
      setLocalSpecialDays(specialHoursToInternal(specialHours));
    }
  }, [open, hours, specialHours]);

  // Check if changed
  const hasChanges =
    JSON.stringify(scheduleToPeriods(schedule)) !==
      JSON.stringify(hours?.periods || []) ||
    JSON.stringify(internalToSpecialHours(localSpecialDays)) !==
      JSON.stringify(specialHours || []);

  const handleSave = async () => {
    const periods = scheduleToPeriods(schedule);
    const special = internalToSpecialHours(localSpecialDays);
    await onSave(
      periods.length > 0 ? { periods } : null,
      special.length > 0 ? special : null,
    );
    onOpenChange(false);
  };

  // Day operations
  const toggleDay = (dayValue: string) => {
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

  const addPeriod = (dayValue: string) => {
    setSchedule((prev) => ({
      ...prev,
      [dayValue]: {
        ...prev[dayValue],
        periods: [...prev[dayValue].periods, { open: "12:00", close: "18:00" }],
      },
    }));
  };

  const removePeriod = (dayValue: string, periodIndex: number) => {
    setSchedule((prev) => {
      const newPeriods = prev[dayValue].periods.filter(
        (_, i) => i !== periodIndex,
      );
      return {
        ...prev,
        [dayValue]: {
          isOpen: newPeriods.length > 0,
          periods: newPeriods,
        },
      };
    });
  };

  const updatePeriod = (
    dayValue: string,
    periodIndex: number,
    field: "open" | "close",
    value: string,
  ) => {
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

  const copyToAllDays = (sourceDayValue: string) => {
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
    toast.success(t("hours_copied"));
  };

  const applyTemplate = (template: (typeof TEMPLATES)[0]) => {
    setSchedule(template.schedule);
    setTemplatesOpen(false);
    toast.success(t("template_applied", { name: t(template.nameKey) }));
  };

  // Special hours operations
  const addSpecialDay = () => {
    const today = new Date();
    const dateStr = today.toISOString().split("T")[0];
    setLocalSpecialDays((prev) => [
      ...prev,
      {
        id: `special-${Date.now()}`,
        date: dateStr,
        label: "",
        isClosed: false,
        openTime: "09:00",
        closeTime: "17:00",
      },
    ]);
  };

  const removeSpecialDay = (id: string) => {
    setLocalSpecialDays((prev) => prev.filter((d) => d.id !== id));
  };

  const updateSpecialDay = (id: string, updates: Partial<SpecialDay>) => {
    setLocalSpecialDays((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="bg-zinc-900 border-zinc-800 w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-orange-500" />
            <SheetTitle className="text-white">{t("hours_title")}</SheetTitle>
            <TipsBubble tipKeys={hoursTipsKeys} t={t} />
          </div>
          <SheetDescription className="text-zinc-400">
            {t("hours_subtitle")}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Templates */}
          <Collapsible open={templatesOpen} onOpenChange={setTemplatesOpen}>
            <CollapsibleTrigger asChild>
              <button className="w-full flex items-center justify-between p-3 bg-zinc-800/50 border border-zinc-700/50 rounded-lg hover:bg-zinc-800 transition-colors">
                <div className="flex items-center gap-2">
                  <Copy className="h-4 w-4 text-zinc-400" />
                  <span className="text-sm font-medium text-zinc-300">
                    {t("quick_templates")}
                  </span>
                </div>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-zinc-400 transition-transform",
                    templatesOpen && "rotate-180",
                  )}
                />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2">
              <div className="grid grid-cols-2 gap-2">
                {TEMPLATES.map((template) => (
                  <button
                    key={template.nameKey}
                    onClick={() => applyTemplate(template)}
                    className="p-3 text-left bg-zinc-800/30 border border-zinc-700/30 rounded-lg hover:bg-zinc-800/60 hover:border-orange-500/30 transition-colors"
                  >
                    <p className="text-sm font-medium text-white">
                      {t(template.nameKey)}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {t(template.descKey)}
                    </p>
                  </button>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Regular Hours */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 px-1">
              <CalendarDays className="h-4 w-4 text-zinc-500" />
              <h3 className="text-sm font-medium text-zinc-300">
                {t("regular_hours")}
              </h3>
            </div>

            <div className="space-y-1.5">
              {DAYS.map((day) => {
                const daySchedule = schedule[day.value];

                return (
                  <div
                    key={day.value}
                    className={cn(
                      "rounded-lg border transition-colors p-2.5",
                      daySchedule.isOpen
                        ? "bg-zinc-800/50 border-zinc-700/50"
                        : "bg-zinc-900/50 border-zinc-800/50",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Switch
                          checked={daySchedule.isOpen}
                          onCheckedChange={() => toggleDay(day.value)}
                          className="data-[state=checked]:bg-orange-500 scale-90"
                        />
                        <span
                          className={cn(
                            "text-sm font-medium w-10",
                            daySchedule.isOpen ? "text-white" : "text-zinc-500",
                          )}
                        >
                          {t(day.labelKey)}
                        </span>
                      </div>

                      {daySchedule.isOpen ? (
                        <div className="flex items-center gap-1.5 flex-1 justify-end flex-wrap">
                          {daySchedule.periods.map((period, idx) => (
                            <div key={idx} className="flex items-center gap-1">
                              <TimeSelect
                                value={period.open}
                                onChange={(v) =>
                                  updatePeriod(day.value, idx, "open", v)
                                }
                                options={TIME_OPTIONS}
                              />
                              <span className="text-zinc-600 text-xs">-</span>
                              <TimeSelect
                                value={period.close}
                                onChange={(v) =>
                                  updatePeriod(day.value, idx, "close", v)
                                }
                                options={CLOSE_TIME_OPTIONS}
                              />
                              {daySchedule.periods.length > 1 && (
                                <button
                                  onClick={() => removePeriod(day.value, idx)}
                                  className="p-0.5 text-zinc-500 hover:text-red-400 transition-colors"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          ))}
                          <Popover>
                            <PopoverTrigger asChild>
                              <button className="p-1 text-zinc-500 hover:text-white hover:bg-zinc-700/50 rounded transition-colors">
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </PopoverTrigger>
                            <PopoverContent
                              side="left"
                              align="center"
                              className="w-36 p-1 bg-zinc-900 border-zinc-700"
                            >
                              <button
                                onClick={() => addPeriod(day.value)}
                                className="w-full text-left text-xs text-zinc-300 hover:bg-zinc-800 px-2 py-1.5 rounded"
                              >
                                {t("add_time_slot")}
                              </button>
                              <button
                                onClick={() => copyToAllDays(day.value)}
                                className="w-full text-left text-xs text-zinc-300 hover:bg-zinc-800 px-2 py-1.5 rounded"
                              >
                                {t("copy_to_all_days")}
                              </button>
                            </PopoverContent>
                          </Popover>
                        </div>
                      ) : (
                        <span className="text-xs text-zinc-500">
                          {t("closed")}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Special Hours */}
          <Collapsible
            open={specialHoursOpen}
            onOpenChange={setSpecialHoursOpen}
          >
            <CollapsibleTrigger asChild>
              <button className="w-full flex items-center justify-between p-3 bg-gradient-to-r from-orange-950/30 to-amber-950/20 border border-orange-500/20 rounded-lg hover:border-orange-500/40 transition-colors">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-orange-400" />
                  <span className="text-sm font-medium text-orange-200">
                    {t("special_hours")}
                  </span>
                  {localSpecialDays.length > 0 && (
                    <span className="text-xs bg-orange-500/20 text-orange-300 px-1.5 py-0.5 rounded">
                      {localSpecialDays.length}
                    </span>
                  )}
                </div>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-orange-400 transition-transform",
                    specialHoursOpen && "rotate-180",
                  )}
                />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-3 space-y-3">
              <p className="text-xs text-zinc-500 px-1">
                {t("special_hours_description")}
              </p>

              {localSpecialDays.map((specialDay) => (
                <div
                  key={specialDay.id}
                  className="p-3 bg-zinc-800/30 border border-zinc-700/50 rounded-lg space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <Input
                      type="date"
                      value={specialDay.date}
                      onChange={(e) =>
                        updateSpecialDay(specialDay.id, {
                          date: e.target.value,
                        })
                      }
                      className="w-[150px] h-8 bg-zinc-800/50 border-zinc-700 text-white text-sm"
                    />
                    <button
                      onClick={() => removeSpecialDay(specialDay.id)}
                      className="p-1.5 text-zinc-500 hover:text-red-400 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={!specialDay.isClosed}
                        onCheckedChange={(checked) =>
                          updateSpecialDay(specialDay.id, {
                            isClosed: !checked,
                          })
                        }
                        className="data-[state=checked]:bg-orange-500 scale-90"
                      />
                      <span className="text-xs text-zinc-400">
                        {specialDay.isClosed ? t("closed") : t("open")}
                      </span>
                    </div>

                    {!specialDay.isClosed && (
                      <div className="flex items-center gap-1">
                        <TimeSelect
                          value={specialDay.openTime}
                          onChange={(v) =>
                            updateSpecialDay(specialDay.id, { openTime: v })
                          }
                          options={TIME_OPTIONS}
                        />
                        <span className="text-zinc-600 text-xs">-</span>
                        <TimeSelect
                          value={specialDay.closeTime}
                          onChange={(v) =>
                            updateSpecialDay(specialDay.id, { closeTime: v })
                          }
                          options={CLOSE_TIME_OPTIONS}
                        />
                      </div>
                    )}
                  </div>

                  <Input
                    placeholder={t("special_hours_label_placeholder")}
                    value={specialDay.label}
                    onChange={(e) =>
                      updateSpecialDay(specialDay.id, { label: e.target.value })
                    }
                    className="h-8 bg-zinc-900/50 border-zinc-700/50 text-white text-xs placeholder:text-zinc-600"
                  />
                </div>
              ))}

              <Button
                variant="outline"
                size="sm"
                onClick={addSpecialDay}
                className="w-full border-dashed border-zinc-700 text-zinc-400 hover:text-white hover:border-orange-500/50 hover:bg-orange-500/5"
              >
                <Plus className="h-4 w-4 mr-2" />
                {t("add_special_date")}
              </Button>
            </CollapsibleContent>
          </Collapsible>
        </div>

        <SheetFooter className="mt-8 gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            {t("cancel")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!hasChanges}
            isLoading={isSaving}
            loadingText={t("saving")}
            className="flex-1 bg-orange-500 text-black hover:bg-orange-400"
          >
            <Save className="h-4 w-4 mr-2" />
            {t("save_changes")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
