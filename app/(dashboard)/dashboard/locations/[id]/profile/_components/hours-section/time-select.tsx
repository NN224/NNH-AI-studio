"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TIME_OPTIONS } from "./hours-constants";

interface TimeSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: typeof TIME_OPTIONS;
  /** Spoken name of the field; the row's day name is the visible label. */
  label: string;
}

export function TimeSelect({
  value,
  onChange,
  options,
  label,
}: TimeSelectProps): React.JSX.Element {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={label}
        className="w-[70px] h-7 text-2xs px-2 tabular-nums"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-[200px]">
        {options.map((opt) => (
          <SelectItem
            key={opt.value}
            value={opt.value}
            className="text-xs tabular-nums"
          >
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
