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
}

export function TimeSelect({
  value,
  onChange,
  options,
}: TimeSelectProps): React.JSX.Element {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-[70px] h-7 bg-ui-3/50 border-ui-4 text-ui-12 text-2xs px-2">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-[200px] bg-ui-2 border-ui-4">
        {options.map((opt) => (
          <SelectItem
            key={opt.value}
            value={opt.value}
            className="text-ui-8 text-xs"
          >
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
