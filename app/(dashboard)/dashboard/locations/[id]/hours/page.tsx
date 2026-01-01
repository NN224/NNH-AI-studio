"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Sun,
  Moon,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { updateLocation } from "@/app/actions/locations";
import { useServerAction } from "@/hooks/use-server-action";
import {
  SectionHeader,
  Card,
  EmptyState,
  PageSkeleton,
} from "@/components/locations/shared";
import { HoursEditSheet } from "@/components/locations/business-info";

// ============================================================================
// Types
// ============================================================================

interface TimePeriod {
  hours?: number;
  minutes?: number;
}

interface HoursPeriod {
  openDay?: string | null;
  closeDay?: string | null;
  openTime?: TimePeriod | null;
  closeTime?: TimePeriod | null;
}

interface SpecialHour {
  startDate: { year: number; month: number; day: number };
  endDate?: { year: number; month: number; day: number };
  isClosed?: boolean;
  openTime?: TimePeriod;
  closeTime?: TimePeriod;
}

interface RegularHours {
  periods?: HoursPeriod[] | null;
}

interface LocationData {
  id: string;
  locationName: string;
  regularHours: RegularHours | null;
  specialHours: SpecialHour[] | null;
}

// ============================================================================
// Helpers
// ============================================================================

const DAYS_ORDER = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];
const DAY_LABELS: Record<string, string> = {
  MONDAY: "Monday",
  TUESDAY: "Tuesday",
  WEDNESDAY: "Wednesday",
  THURSDAY: "Thursday",
  FRIDAY: "Friday",
  SATURDAY: "Saturday",
  SUNDAY: "Sunday",
};

function formatTime(time: TimePeriod | null | undefined): string {
  if (!time || typeof time.hours !== "number") return "";
  const h = time.hours;
  const m = time.minutes || 0;
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hour}:${m.toString().padStart(2, "0")} ${ampm}`;
}

function formatDate(date: { year: number; month: number; day: number }): string {
  return new Date(date.year, date.month - 1, date.day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function isToday(day: string): boolean {
  const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  return days[new Date().getDay()] === day;
}

function getCurrentStatus(regularHours: RegularHours | null): { isOpen: boolean; text: string } | null {
  if (!regularHours?.periods?.length) return null;

  const now = new Date();
  const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const today = days[now.getDay()];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todayPeriods = regularHours.periods.filter((p) => p.openDay === today);
  if (todayPeriods.length === 0) return { isOpen: false, text: "Closed today" };

  for (const period of todayPeriods) {
    const openHours = period.openTime?.hours ?? 0;
    const openMinutes = period.openTime?.minutes ?? 0;
    const closeHours = period.closeTime?.hours ?? 24;
    const closeMinutes = period.closeTime?.minutes ?? 0;

    const openTime = openHours * 60 + openMinutes;
    const closeTime = closeHours * 60 + closeMinutes;

    if (openHours === 0 && closeHours === 24) {
      return { isOpen: true, text: "Open 24 hours" };
    }

    if (currentMinutes >= openTime && currentMinutes < closeTime) {
      return { isOpen: true, text: `Open · Closes ${formatTime(period.closeTime)}` };
    }
  }

  // Find next opening time
  const nextPeriod = todayPeriods.find((p) => {
    const openTime = (p.openTime?.hours ?? 0) * 60 + (p.openTime?.minutes ?? 0);
    return openTime > currentMinutes;
  });

  if (nextPeriod) {
    return { isOpen: false, text: `Closed · Opens ${formatTime(nextPeriod.openTime)}` };
  }

  return { isOpen: false, text: "Closed" };
}

// ============================================================================
// Main Component
// ============================================================================

export default function HoursPage() {
  const params = useParams();
  const locationId = params.id as string;

  const [location, setLocation] = useState<LocationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hoursSheetOpen, setHoursSheetOpen] = useState(false);

  const { execute: executeUpdate, isPending: isUpdating } = useServerAction(
    updateLocation,
    { successMessage: "Hours updated!", showErrorToast: true }
  );

  // Fetch data
  useEffect(() => {
    async function fetchLocation() {
      try {
        const response = await fetch(`/api/locations/${locationId}`);
        if (!response.ok) throw new Error("Location not found");
        const data = await response.json();
        setLocation(data);
      } catch {
        toast.error("Failed to load location data");
      } finally {
        setIsLoading(false);
      }
    }
    fetchLocation();
  }, [locationId]);

  const handleUpdate = useCallback(
    async (regularHours: RegularHours | null, specialHours: SpecialHour[] | null) => {
      const result = await executeUpdate({
        locationId,
        data: { regularHours, specialHours },
      });
      if (result?.success) {
        setLocation((prev) => (prev ? { ...prev, regularHours, specialHours } : null));
      }
      return result?.success;
    },
    [executeUpdate, locationId]
  );

  if (isLoading) return <PageSkeleton />;
  if (!location) return null;

  const hasHours = location.regularHours?.periods && location.regularHours.periods.length > 0;
  const hasSpecialHours = location.specialHours && location.specialHours.length > 0;
  const currentStatus = getCurrentStatus(location.regularHours);

  return (
    <>
      <HoursEditSheet
        open={hoursSheetOpen}
        onOpenChange={setHoursSheetOpen}
        hours={location.regularHours}
        specialHours={location.specialHours}
        onSave={async (hours, specialHours) => {
          await handleUpdate(hours, specialHours ?? null);
        }}
        isSaving={isUpdating}
      />

      <div className="p-6 space-y-8 max-w-4xl mx-auto">
        {/* ═══════════════════════════════════════════════════════
            CURRENT STATUS
        ═══════════════════════════════════════════════════════ */}
        {currentStatus && (
          <Card className={cn(currentStatus.isOpen ? "border-emerald-500/20" : "border-zinc-700")}>
            <div className="flex items-center gap-4">
              <div
                className={cn(
                  "p-3 rounded-xl",
                  currentStatus.isOpen ? "bg-emerald-500/10" : "bg-zinc-800"
                )}
              >
                {currentStatus.isOpen ? (
                  <Sun className="h-6 w-6 text-emerald-400" />
                ) : (
                  <Moon className="h-6 w-6 text-zinc-400" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full",
                      currentStatus.isOpen ? "bg-emerald-500 animate-pulse" : "bg-zinc-500"
                    )}
                  />
                  <span
                    className={cn(
                      "text-lg font-semibold",
                      currentStatus.isOpen ? "text-emerald-400" : "text-zinc-400"
                    )}
                  >
                    {currentStatus.isOpen ? "Open Now" : "Closed"}
                  </span>
                </div>
                <p className="text-sm text-zinc-500">{currentStatus.text}</p>
              </div>
            </div>
          </Card>
        )}

        {/* ═══════════════════════════════════════════════════════
            REGULAR HOURS
        ═══════════════════════════════════════════════════════ */}
        <section>
          <SectionHeader
            icon={Clock}
            title="Business Hours"
            description="Your regular weekly operating hours"
            action={{ label: hasHours ? "Edit Hours" : "Set Hours", onClick: () => setHoursSheetOpen(true) }}
          />

          {hasHours ? (
            <Card>
              <div className="divide-y divide-white/5 -m-4">
                {DAYS_ORDER.map((day) => {
                  const periods = location.regularHours?.periods?.filter((p) => p.openDay === day) || [];
                  const isClosed = periods.length === 0;
                  // Check if 24 hours - Google API format:
                  // openTime: {} (empty object) and closeTime: {hours: 24}
                  const is24Hours = periods.length > 0 && periods.some(
                    (p) => {
                      const hasNoOpenTime = !p.openTime?.hours && p.openTime?.hours !== 0;
                      const closeIs24 = p.closeTime?.hours === 24;
                      return hasNoOpenTime && closeIs24;
                    }
                  );
                  const today = isToday(day);

                  return (
                    <div
                      key={day}
                      className={cn(
                        "flex items-center justify-between p-4",
                        today && "bg-primary/5"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        {today && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
                        <span className={cn("text-sm font-medium", today ? "text-white" : "text-zinc-300")}>
                          {DAY_LABELS[day]}
                        </span>
                        {today && (
                          <span className="text-xs text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                            Today
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        {isClosed ? (
                          <span className="text-sm text-zinc-500">Closed</span>
                        ) : is24Hours ? (
                          <span className="text-sm text-emerald-400">Open 24 hours</span>
                        ) : (
                          <div className="space-y-1">
                            {periods.map((period, i) => (
                              <span key={i} className="text-sm text-zinc-300 block">
                                {formatTime(period.openTime)} – {formatTime(period.closeTime)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ) : (
            <EmptyState
              icon={Clock}
              title="No Hours Set"
              description="Add your business hours so customers know when you're open"
              action={{ label: "Set Hours", onClick: () => setHoursSheetOpen(true) }}
            />
          )}
        </section>

        {/* ═══════════════════════════════════════════════════════
            SPECIAL HOURS
        ═══════════════════════════════════════════════════════ */}
        <section>
          <SectionHeader
            icon={Calendar}
            title="Special Hours"
            description="Holidays and exceptions to your regular hours"
            action={{ label: "Manage", onClick: () => setHoursSheetOpen(true) }}
          />

          {hasSpecialHours ? (
            <Card>
              <div className="divide-y divide-white/5 -m-4">
                {location.specialHours!.map((special, i) => (
                  <div key={i} className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      {special.isClosed ? (
                        <AlertCircle className="h-4 w-4 text-red-400" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      )}
                      <div>
                        <span className="text-sm font-medium text-white">
                          {formatDate(special.startDate)}
                          {special.endDate && ` – ${formatDate(special.endDate)}`}
                        </span>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "text-sm",
                        special.isClosed ? "text-red-400" : "text-zinc-300"
                      )}
                    >
                      {special.isClosed
                        ? "Closed"
                        : `${formatTime(special.openTime)} – ${formatTime(special.closeTime)}`}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          ) : (
            <Card className="border-dashed">
              <div className="flex items-center gap-4 py-2">
                <Calendar className="h-5 w-5 text-zinc-500" />
                <div className="flex-1">
                  <p className="text-sm text-zinc-400">No special hours configured</p>
                  <p className="text-xs text-zinc-600">Add holiday hours or temporary changes</p>
                </div>
                <button
                  onClick={() => setHoursSheetOpen(true)}
                  className="text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                >
                  Add Special Hours
                </button>
              </div>
            </Card>
          )}
        </section>
      </div>
    </>
  );
}
