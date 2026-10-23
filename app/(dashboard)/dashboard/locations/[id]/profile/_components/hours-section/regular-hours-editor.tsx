"use client";

import type React from "react";
import { DAYS } from "./hours-constants";
import type { DaySchedule } from "./hours-helpers";
import { DayRow } from "./day-row";

interface RegularHoursEditorProps {
  schedule: Record<string, DaySchedule>;
  getDayShortName: (dayValue: string) => string;
  onToggleDay: (dayValue: string) => void;
  onUpdatePeriod: (
    dayValue: string,
    periodIndex: number,
    field: "open" | "close",
    value: string,
  ) => void;
  onAddPeriod: (dayValue: string) => void;
  onRemovePeriod: (dayValue: string, periodIndex: number) => void;
  onCopyToAll: (dayValue: string) => void;
}

export function RegularHoursEditor({
  schedule,
  getDayShortName,
  onToggleDay,
  onUpdatePeriod,
  onAddPeriod,
  onRemovePeriod,
  onCopyToAll,
}: RegularHoursEditorProps): React.JSX.Element {
  return (
    <div className="space-y-1">
      {DAYS.map((day) => (
        <DayRow
          key={day.value}
          dayValue={day.value}
          dayName={getDayShortName(day.value)}
          daySchedule={schedule[day.value]}
          onToggle={onToggleDay}
          onUpdatePeriod={onUpdatePeriod}
          onAddPeriod={onAddPeriod}
          onRemovePeriod={onRemovePeriod}
          onCopyToAll={onCopyToAll}
        />
      ))}
    </div>
  );
}
