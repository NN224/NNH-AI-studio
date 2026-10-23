"use client";

import type React from "react";
import { Clock, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { getCurrentHoursStatus } from "@/lib/profile/opening-hours";
import { Button } from "@/components/ui/button";
import { useTranslations } from "next-intl";
import type {
  ProfileData,
} from "../../hooks/use-profile-data";
import { SectionWrapper } from "../section-wrapper";
import { TEMPLATES } from "./hours-constants";
import { formatTime } from "./hours-helpers";
import { useHoursState } from "./use-hours-state";
import { RegularHoursEditor } from "./regular-hours-editor";
import { SpecialHoursEditor } from "./special-hours-editor";
import { HoursStatusCard } from "./hours-status-card";
import { WeeklyHoursGrid } from "./weekly-hours-grid";
import { SpecialHoursList } from "./special-hours-list";

interface HoursSectionProps {
  data: ProfileData;
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>;
  isUpdating: boolean;
  disabled?: boolean;
}

export function HoursSection({
  data,
  onUpdate,
  isUpdating,
  disabled,
}: HoursSectionProps): React.JSX.Element {
  const t = useTranslations("profile");
  const {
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
  } = useHoursState(data, onUpdate);

  const regularPeriods = data.regularHours?.periods ?? [];
  const specialHours = data.specialHours ?? [];
  const hasHours = regularPeriods.length > 0;
  const hasSpecialHours = specialHours.length > 0;
  const currentStatus = getCurrentHoursStatus(
    data.regularHours,
    data.specialHours,
  );
  const statusText =
    currentStatus !== null
      ? currentStatus.isOpen
        ? t("open_now")
        : currentStatus.statusKey === "closed_today"
          ? t("closed_today")
          : t("closed")
      : t("not_set");
  const currentStatusDetail =
    currentStatus?.statusKey === "closes_at" && currentStatus.closeTime
      ? t("closes_at", { time: formatTime(currentStatus.closeTime) })
      : currentStatus !== null
        ? t(currentStatus.statusKey)
        : "";

  const isComplete = hasHours;
  const percentage = isComplete ? 100 : 0;

  return (
    <SectionWrapper
      title={t("business_hours")}
      subtitle={statusText}
      icon={Clock}
      isComplete={isComplete}
      percentage={percentage}
      isEditing={isEditing}
      disabled={disabled}
      onEdit={() => setIsEditing(true)}
      onCancel={handleCancel}
      onSave={handleSave}
      isSaving={isUpdating}
      preview={
        currentStatus !== null ? (
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "w-2 h-2 rounded-full",
                currentStatus.isOpen
                  ? "bg-emerald-500 animate-pulse"
                  : "bg-ui-6",
              )}
            />
            <span
              className={cn(
                "text-xs",
                currentStatus.isOpen ? "text-emerald-400" : "text-ui-7",
              )}
            >
              {currentStatus.isOpen ? t("open") : t("closed")}
            </span>
          </div>
        ) : null
      }
      editContent={
        <div className="space-y-4">
          {/* Templates */}
          <div className="flex gap-2">
            {TEMPLATES.map((template) => (
              <Button
                key={template.name}
                variant="outline"
                size="xs"
                onClick={() => applyTemplate(template)}
              >
                {template.name}
              </Button>
            ))}
          </div>

          {/* Weekly Schedule */}
          <RegularHoursEditor
            schedule={schedule}
            getDayShortName={getDayShortName}
            onToggleDay={toggleDay}
            onUpdatePeriod={updatePeriod}
            onAddPeriod={addPeriod}
            onRemovePeriod={removePeriod}
            onCopyToAll={copyToAllDays}
          />

          {/* Special Hours */}
          <SpecialHoursEditor
            specialDays={specialDays}
            open={specialHoursOpen}
            onOpenChange={setSpecialHoursOpen}
            onUpdateDay={updateSpecialDay}
            onRemoveDay={removeSpecialDay}
            onAddDay={addSpecialDay}
          />
        </div>
      }
    >
      {/* View Mode Content */}
      {hasHours ? (
        <div className="space-y-4">
          {/* Current Status Card */}
          {currentStatus !== null && (
            <HoursStatusCard
              currentStatus={currentStatus}
              statusDetail={currentStatusDetail}
            />
          )}

          {/* Weekly Schedule */}
          <WeeklyHoursGrid
            regularPeriods={regularPeriods}
            getDayShortName={getDayShortName}
          />

          {/* Special Hours */}
          {hasSpecialHours && <SpecialHoursList specialHours={specialHours} />}
        </div>
      ) : (
        <div className="flex items-center gap-4 py-4">
          <AlertCircle className="h-5 w-5 text-warning shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-foreground font-medium">
              {t("no_hours_set")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("no_hours_set_hint")}
            </p>
          </div>
        </div>
      )}
    </SectionWrapper>
  );
}
