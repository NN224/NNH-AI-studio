"use client";

import type React from "react";
import { Calendar, ChevronDown, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useTranslations } from "next-intl";
import { CLOSE_TIME_OPTIONS, TIME_OPTIONS } from "./hours-constants";
import type { SpecialDay } from "./hours-helpers";
import { TimeSelect } from "./time-select";

interface SpecialHoursEditorProps {
  specialDays: SpecialDay[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateDay: (id: string, updates: Partial<SpecialDay>) => void;
  onRemoveDay: (id: string) => void;
  onAddDay: () => void;
}

export function SpecialHoursEditor({
  specialDays,
  open,
  onOpenChange,
  onUpdateDay,
  onRemoveDay,
  onAddDay,
}: SpecialHoursEditorProps): React.JSX.Element {
  const t = useTranslations("profile");

  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          size="auto"
          className="w-full justify-between whitespace-normal rounded-lg text-start font-normal items-center p-2"
        >
          <div className="flex items-center gap-2">
            <Calendar className="size-3.5 text-brand-400" />
            <span className="text-xs font-medium text-brand-200">
              {t("special_hours")}
            </span>
            {specialDays.length > 0 && (
              <span className="text-2xs bg-brand-500/20 text-brand-300 px-1.5 py-0.5 rounded">
                {specialDays.length}
              </span>
            )}
          </div>
          <ChevronDown
            className={cn(
              "size-3.5 text-brand-400 transition-transform",
              open && "rotate-180",
            )}
          />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 space-y-2">
        {specialDays.map((sd) => (
          <div
            key={sd.id}
            className="p-2 bg-ui-3/30 border border-border rounded-lg space-y-2"
          >
            <div className="flex items-center justify-between">
              <Input
                type="date"
                value={sd.date}
                onChange={(e) => onUpdateDay(sd.id, { date: e.target.value })}
                className="w-[130px] h-7 bg-ui-3/50 border-ui-4 text-ui-12 text-xs"
              />
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => onRemoveDay(sd.id)}
              >
                <X className="size-3.5" />
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={!sd.isClosed}
                onCheckedChange={(checked) =>
                  onUpdateDay(sd.id, { isClosed: !checked })
                }
                className="data-[state=checked]:bg-brand-500 scale-75"
              />
              <span className="text-2xs text-ui-7">
                {sd.isClosed ? t("closed") : t("open")}
              </span>
              {!sd.isClosed && (
                <div className="flex items-center gap-0.5 ms-auto">
                  <TimeSelect
                    value={sd.openTime}
                    onChange={(v) => onUpdateDay(sd.id, { openTime: v })}
                    options={TIME_OPTIONS}
                  />
                  <span className="text-muted-foreground text-2xs">-</span>
                  <TimeSelect
                    value={sd.closeTime}
                    onChange={(v) => onUpdateDay(sd.id, { closeTime: v })}
                    options={CLOSE_TIME_OPTIONS}
                  />
                </div>
              )}
            </div>
          </div>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={onAddDay}
          className="w-full border-dashed border-ui-4 text-ui-7 hover:text-ui-12 text-xs h-8"
        >
          <Plus className="h-3.5 w-3.5 me-1" />
          {t("add_special_date")}
        </Button>
      </CollapsibleContent>
    </Collapsible>
  );
}
