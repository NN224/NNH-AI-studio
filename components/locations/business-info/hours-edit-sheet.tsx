"use client";

import { useState } from "react";
import { Clock, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { HoursEditor } from "@/components/locations/hours-editor";
import { HoursTemplates } from "@/components/locations/hours-templates";
import { toast } from "sonner";

interface HoursPeriod {
  openDay?: string | null;
  openTime?: { hours?: number; minutes?: number } | null;
  closeDay?: string | null;
  closeTime?: { hours?: number; minutes?: number } | null;
}

interface RegularHours {
  periods?: HoursPeriod[] | null;
}

interface HoursEditSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hours: RegularHours | null;
  onSave: (hours: RegularHours | null) => Promise<void>;
  isSaving?: boolean;
}

export function HoursEditSheet({
  open,
  onOpenChange,
  hours,
  onSave,
  isSaving = false,
}: HoursEditSheetProps) {
  const [localHours, setLocalHours] = useState<RegularHours | null>(hours);

  // Reset state when sheet opens
  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setLocalHours(hours);
    }
    onOpenChange(newOpen);
  };

  const handleSave = async () => {
    await onSave(localHours);
    onOpenChange(false);
  };

  const handleApplyTemplate = (periods: HoursPeriod[]) => {
    setLocalHours({ periods });
    toast.success("Template applied!");
  };

  // Check if hours have changed
  const hasChanges = JSON.stringify(localHours) !== JSON.stringify(hours);

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="bg-zinc-900 border-zinc-800 w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-white flex items-center gap-2">
            <Clock className="h-5 w-5 text-zinc-400" />
            Business Hours
          </SheetTitle>
          <SheetDescription className="text-zinc-400">
            Set when your business is open
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {/* Templates */}
          <div className="flex justify-end">
            <HoursTemplates onApply={handleApplyTemplate} />
          </div>

          {/* Hours Editor */}
          <HoursEditor
            value={localHours}
            onChange={(value) => setLocalHours(value)}
          />
        </div>

        <SheetFooter className="mt-8">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving || !hasChanges}
            className="flex-1 bg-primary text-white hover:bg-primary/90"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
