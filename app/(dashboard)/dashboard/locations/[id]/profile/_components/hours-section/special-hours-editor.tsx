"use client";

import type React from "react";
import { Calendar, ChevronDown, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
  const tSettings = useTranslations("settings");

  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          size="auto"
          // shortcut: Radix asChild overwrites Button's data-slot; drop once Button spreads props first.
          data-slot="button"
          className="w-full justify-between whitespace-normal text-start font-normal items-center p-2"
        >
          <div className="flex items-center gap-2">
            <Calendar className="size-3.5 text-muted-foreground" />
            <span className="text-xs font-medium text-foreground">
              {t("special_hours")}
            </span>
            {specialDays.length > 0 && (
              <Badge variant="outline" className="tabular-nums">
                {specialDays.length}
              </Badge>
            )}
          </div>
          <ChevronDown
            className={cn(
              "size-3.5 text-muted-foreground transition-transform",
              open && "rotate-180",
            )}
          />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2 space-y-2">
        {specialDays.map((sd) => (
          <Card key={sd.id} size="compact" className="p-2 space-y-2">
            <div className="flex items-center justify-between">
              <Input
                type="date"
                value={sd.date}
                onChange={(e) => onUpdateDay(sd.id, { date: e.target.value })}
                aria-label={t("special_hours")}
                className="w-[130px] h-7 text-xs tabular-nums"
              />
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => onRemoveDay(sd.id)}
                aria-label={tSettings("remove")}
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
                aria-label={sd.isClosed ? t("closed") : t("open")}
                className="scale-75"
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
                    label={t("open")}
                  />
                  <span className="text-muted-foreground text-2xs">-</span>
                  <TimeSelect
                    value={sd.closeTime}
                    onChange={(v) => onUpdateDay(sd.id, { closeTime: v })}
                    options={CLOSE_TIME_OPTIONS}
                    label={t("closed")}
                  />
                </div>
              )}
            </div>
          </Card>
        ))}
        <Button
          variant="outline"
          size="sm"
          onClick={onAddDay}
          className="w-full text-xs"
        >
          <Plus className="h-3.5 w-3.5 me-1" />
          {t("add_special_date")}
        </Button>
      </CollapsibleContent>
    </Collapsible>
  );
}
