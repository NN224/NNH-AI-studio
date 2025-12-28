// components/locations/hours-templates.tsx
"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, ChevronDown, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TimePeriod {
  openDay: string;
  openTime: { hours: number; minutes: number };
  closeDay: string;
  closeTime: { hours: number; minutes: number };
}

interface HoursTemplate {
  id: string;
  label: string;
  description: string;
  emoji: string;
  periods: TimePeriod[];
}

// Days of the week
const ALL_DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const WEEKDAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];
const _WEEKEND = ["SATURDAY", "SUNDAY"];

// Helper to create periods for multiple days
function createPeriods(
  days: string[],
  openTime: { hours: number; minutes: number },
  closeTime: { hours: number; minutes: number }
): TimePeriod[] {
  return days.map(day => ({
    openDay: day,
    openTime,
    closeDay: day,
    closeTime,
  }));
}

// Predefined templates
const TEMPLATES: HoursTemplate[] = [
  {
    id: "24-7",
    label: "24/7",
    description: "Open all day, every day",
    emoji: "🌙",
    periods: ALL_DAYS.map(day => ({
      openDay: day,
      openTime: { hours: 0, minutes: 0 },
      closeDay: day,
      closeTime: { hours: 24, minutes: 0 },
    })),
  },
  {
    id: "standard-9-5",
    label: "Standard Office",
    description: "Mon-Fri 9:00 AM - 5:00 PM",
    emoji: "💼",
    periods: createPeriods(WEEKDAYS, { hours: 9, minutes: 0 }, { hours: 17, minutes: 0 }),
  },
  {
    id: "standard-9-6",
    label: "Extended Office",
    description: "Mon-Fri 9:00 AM - 6:00 PM",
    emoji: "🏢",
    periods: createPeriods(WEEKDAYS, { hours: 9, minutes: 0 }, { hours: 18, minutes: 0 }),
  },
  {
    id: "retail-10-9",
    label: "Retail Hours",
    description: "Mon-Sat 10:00 AM - 9:00 PM",
    emoji: "🛍️",
    periods: [
      ...createPeriods([...WEEKDAYS, "SATURDAY"], { hours: 10, minutes: 0 }, { hours: 21, minutes: 0 }),
    ],
  },
  {
    id: "restaurant-lunch-dinner",
    label: "Restaurant",
    description: "Lunch & Dinner with break",
    emoji: "🍽️",
    periods: ALL_DAYS.flatMap(day => [
      { openDay: day, openTime: { hours: 11, minutes: 0 }, closeDay: day, closeTime: { hours: 15, minutes: 0 } },
      { openDay: day, openTime: { hours: 18, minutes: 0 }, closeDay: day, closeTime: { hours: 23, minutes: 0 } },
    ]),
  },
  {
    id: "cafe-morning",
    label: "Cafe / Coffee Shop",
    description: "Early morning to evening",
    emoji: "☕",
    periods: createPeriods(ALL_DAYS, { hours: 7, minutes: 0 }, { hours: 20, minutes: 0 }),
  },
  {
    id: "gym-extended",
    label: "Gym / Fitness",
    description: "Early to late, all week",
    emoji: "💪",
    periods: createPeriods(ALL_DAYS, { hours: 6, minutes: 0 }, { hours: 22, minutes: 0 }),
  },
  {
    id: "nightclub",
    label: "Nightclub / Bar",
    description: "Evening to late night",
    emoji: "🌃",
    periods: [
      ...createPeriods(["THURSDAY", "FRIDAY", "SATURDAY"], { hours: 21, minutes: 0 }, { hours: 24, minutes: 0 }),
    ],
  },
  {
    id: "spa-wellness",
    label: "Spa / Wellness",
    description: "Relaxed hours, closed Monday",
    emoji: "🧘",
    periods: createPeriods(
      ["TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"],
      { hours: 10, minutes: 0 },
      { hours: 20, minutes: 0 }
    ),
  },
  {
    id: "uae-standard",
    label: "UAE Standard",
    description: "Sat-Thu, closed Friday",
    emoji: "🇦🇪",
    periods: createPeriods(
      ["SATURDAY", "SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY"],
      { hours: 9, minutes: 0 },
      { hours: 18, minutes: 0 }
    ),
  },
];

interface HoursTemplatesProps {
  onApply: (periods: TimePeriod[]) => void;
  disabled?: boolean;
}

export function HoursTemplates({ onApply, disabled }: HoursTemplatesProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const handleSelect = (template: HoursTemplate) => {
    setSelectedId(template.id);
    onApply(template.periods);
    setIsOpen(false);
    
    // Reset selection after a short delay
    setTimeout(() => setSelectedId(null), 1000);
  };

  return (
    <div className="relative">
      {/* Trigger Button */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className={cn(
          "gap-1.5 border-white/10 text-xs text-zinc-400 hover:bg-white/5 hover:text-white",
          isOpen && "bg-white/5 text-white"
        )}
      >
        <Clock className="h-3.5 w-3.5" />
        Templates
        <ChevronDown className={cn("h-3 w-3 transition-transform", isOpen && "rotate-180")} />
      </Button>

      {/* Dropdown Panel */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <div 
              className="fixed inset-0 z-40" 
              onClick={() => setIsOpen(false)} 
            />
            
            <motion.div
              initial={{ opacity: 0, y: -5, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -5, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-white/10 bg-zinc-900/98 p-2 shadow-xl backdrop-blur-lg"
            >
              <p className="mb-2 px-2 text-xs font-medium text-zinc-500">
                Quick Templates
              </p>
              
              <div className="max-h-[320px] overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-700">
                {TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => handleSelect(template)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-all",
                      selectedId === template.id
                        ? "bg-primary/10 text-white"
                        : "text-zinc-300 hover:bg-white/5"
                    )}
                  >
                    <span className="text-xl">{template.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{template.label}</p>
                      <p className="text-xs text-zinc-500 truncate">{template.description}</p>
                    </div>
                    {selectedId === template.id && (
                      <Check className="h-4 w-4 text-primary flex-shrink-0" />
                    )}
                  </button>
                ))}
              </div>
              
              <div className="mt-2 border-t border-white/5 pt-2">
                <p className="px-2 text-xs text-zinc-500">
                  Select a template to apply. You can customize after.
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
