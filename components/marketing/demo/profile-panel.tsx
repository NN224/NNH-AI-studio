"use client";

import type React from "react";
import { useState, useMemo, useRef, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { AnimatePresence, motion } from "framer-motion";
import {
  Clock,
  Sparkles,
  Phone,
  Globe,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  CalendarDays,
  FileText,
  Moon,
} from "lucide-react";

interface DayHour {
  isOpen: boolean;
  openTime: string;
  closeTime: string;
}

interface ProfileDataState {
  hours: DayHour[];
  hasRamadanHours: boolean;
  phone: string;
  website: string;
  description: string;
}

const TIME_OPTIONS = [
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
  "19:00",
  "20:00",
  "21:00",
  "22:00",
  "23:00",
  "23:30",
  "00:00",
  "01:00",
  "02:00",
  "03:00",
];

const INITIAL_HOURS: DayHour[] = [
  { isOpen: true, openTime: "12:00", closeTime: "23:30" }, // Mon
  { isOpen: true, openTime: "12:00", closeTime: "23:30" }, // Tue
  { isOpen: true, openTime: "12:00", closeTime: "23:30" }, // Wed
  { isOpen: true, openTime: "12:00", closeTime: "01:00" }, // Thu
  { isOpen: true, openTime: "12:00", closeTime: "02:00" }, // Fri
  { isOpen: true, openTime: "12:00", closeTime: "02:00" }, // Sat
  { isOpen: true, openTime: "12:00", closeTime: "23:30" }, // Sun
];

const INITIAL_STATE: ProfileDataState = {
  hours: INITIAL_HOURS,
  hasRamadanHours: false,
  phone: "+971 4 000 0000",
  website: "https://zaytouna.example",
  description:
    "Mediterranean lounge and open-air terrace in Downtown Dubai, featuring authentic mezze, specialty beverages, and shisha overlooking the Burj Khalifa.",
};

const IMPROVED_DESCRIPTION =
  "Experience refined Mediterranean dining in the heart of Downtown Dubai at Zaytouna Lounge. Enjoy panoramic Burj Khalifa views, handcrafted mocktails, artisanal mezze, and nightly live music on our open-air terrace. Perfect for intimate gatherings, business dinners, and late-night lounge experiences.";

export function ProfilePanel(): React.JSX.Element {
  const t = useTranslations("landing_demo.profile");
  const locale = useLocale();

  // State management for current vs saved baseline
  const [currentState, setCurrentState] = useState<ProfileDataState>(INITIAL_STATE);
  const [savedState, setSavedState] = useState<ProfileDataState>(INITIAL_STATE);

  // Status indicators
  const [isImprovingAI, setIsImprovingAI] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [justSaved, setJustSaved] = useState<boolean>(false);

  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearInterval(typingTimerRef.current);
    };
  }, []);

  // Format localized day names via Intl.DateTimeFormat (Mon - Sun)
  const dayNames = useMemo(() => {
    try {
      const formatter = new Intl.DateTimeFormat(locale, { weekday: "long" });
      return Array.from({ length: 7 }, (_, i) => {
        // Oct 19, 2026 is Monday
        const date = new Date(2026, 9, 19 + i);
        return formatter.format(date);
      });
    } catch {
      return ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    }
  }, [locale]);

  // Check for unsaved modifications
  const hasChanges = useMemo(() => {
    return JSON.stringify(currentState) !== JSON.stringify(savedState);
  }, [currentState, savedState]);

  // Handlers for Hours updates
  const handleToggleDay = (index: number): void => {
    setCurrentState((prev) => {
      const updated = [...prev.hours];
      updated[index] = { ...updated[index], isOpen: !updated[index].isOpen };
      return { ...prev, hours: updated };
    });
  };

  const handleTimeChange = (
    index: number,
    field: "openTime" | "closeTime",
    value: string
  ): void => {
    setCurrentState((prev) => {
      const updated = [...prev.hours];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, hours: updated };
    });
  };

  // Special Hours handler
  const handleToggleRamadanHours = (add: boolean): void => {
    setCurrentState((prev) => ({
      ...prev,
      hasRamadanHours: add,
    }));
  };

  // AI Description Improvement with typing effect
  const handleImproveWithAI = (): void => {
    if (typingTimerRef.current) clearInterval(typingTimerRef.current);
    setIsImprovingAI(true);

    let charIdx = 0;
    setCurrentState((prev) => ({ ...prev, description: "" }));

    const stepSize = Math.max(4, Math.floor(IMPROVED_DESCRIPTION.length / 20));

    typingTimerRef.current = setInterval(() => {
      charIdx += stepSize;
      if (charIdx >= IMPROVED_DESCRIPTION.length) {
        setCurrentState((prev) => ({ ...prev, description: IMPROVED_DESCRIPTION }));
        setIsImprovingAI(false);
        if (typingTimerRef.current) clearInterval(typingTimerRef.current);
      } else {
        setCurrentState((prev) => ({
          ...prev,
          description: IMPROVED_DESCRIPTION.slice(0, charIdx),
        }));
      }
    }, 20);
  };

  // Discard changes
  const handleDiscard = (): void => {
    if (typingTimerRef.current) clearInterval(typingTimerRef.current);
    setIsImprovingAI(false);
    setCurrentState(savedState);
  };

  // Save to Google
  const handleSave = (): void => {
    if (isSaving) return;
    setIsSaving(true);

    setTimeout(() => {
      setIsSaving(false);
      setJustSaved(true);
      setSavedState(currentState);

      setTimeout(() => {
        setJustSaved(false);
      }, 1400);
    }, 900);
  };

  return (
    <div className="relative h-full overflow-y-auto p-4 sm:p-5 space-y-6">
      {/* Section 1: Opening Hours */}
      <section className="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-border/60">
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Clock className="size-4 text-muted-foreground" />
              {t("hours_title")}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("hours_subtitle")}
            </p>
          </div>
        </div>

        {/* 7 Days List */}
        <div className="space-y-2">
          {currentState.hours.map((day, idx) => (
            <div
              key={idx}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 rounded-lg bg-background border border-border/60 text-xs"
            >
              {/* Day Label & Open Toggle */}
              <div className="flex items-center justify-between sm:justify-start gap-3 w-full sm:w-44">
                <span className="font-medium text-foreground w-28 truncate">
                  {dayNames[idx]}
                </span>

                {/* Closed / Open Switch */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={day.isOpen}
                  onClick={() => handleToggleDay(idx)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] ${
                    day.isOpen ? "bg-[#FF6B00]" : "bg-muted"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      day.isOpen ? "translate-x-4 rtl:-translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Time Selectors or Closed Badge */}
              <div className="flex items-center gap-2">
                {day.isOpen ? (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={day.openTime}
                      onChange={(e) => handleTimeChange(idx, "openTime", e.target.value)}
                      className="px-2 py-1 rounded-md bg-card border border-border text-foreground text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]"
                    >
                      {TIME_OPTIONS.map((time) => (
                        <option key={`open-${time}`} value={time}>
                          {time}
                        </option>
                      ))}
                    </select>

                    <span className="text-muted-foreground text-[11px] px-1">
                      {t("to")}
                    </span>

                    <select
                      value={day.closeTime}
                      onChange={(e) => handleTimeChange(idx, "closeTime", e.target.value)}
                      className="px-2 py-1 rounded-md bg-card border border-border text-foreground text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]"
                    >
                      {TIME_OPTIONS.map((time) => (
                        <option key={`close-${time}`} value={time}>
                          {time}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-muted text-muted-foreground">
                    {t("closed")}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Special Hours */}
      <section className="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/60">
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <CalendarDays className="size-4 text-muted-foreground" />
              {t("special_hours_title")}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("special_hours_subtitle")}
            </p>
          </div>

          {!currentState.hasRamadanHours && (
            <button
              type="button"
              onClick={() => handleToggleRamadanHours(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-card border border-border text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]"
            >
              <Moon className="size-3.5 text-[#FF6B00]" />
              <span>{t("add_ramadan_hours")}</span>
            </button>
          )}
        </div>

        {currentState.hasRamadanHours ? (
          <div className="p-3 rounded-lg bg-background border border-border/70 flex items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <Moon className="size-3.5 text-[#FF6B00] shrink-0" />
                <span className="font-semibold text-foreground truncate">
                  {t("ramadan_title")}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#FF6B00]/10 text-[#FF6B00] border border-[#FF6B00]/20">
                  {t("ramadan_hours_val")}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground ps-5.5">
                {t("ramadan_dates")}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleToggleRamadanHours(false)}
              className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive"
              title={t("remove")}
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground py-2 text-center sm:text-start">
            No special seasonal hours configured. Add Ramadan hours with one click.
          </p>
        )}
      </section>

      {/* Section 3: Contact & Web */}
      <section className="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="pb-2 border-b border-border/60">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Phone className="size-4 text-muted-foreground" />
            {t("contact_title")}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-foreground mb-1.5 flex items-center gap-1.5">
              <Phone className="size-3.5 text-muted-foreground" />
              {t("phone_label")}
            </label>
            <input
              type="text"
              value={currentState.phone}
              onChange={(e) =>
                setCurrentState((prev) => ({ ...prev, phone: e.target.value }))
              }
              placeholder={t("phone_placeholder")}
              className="w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]"
            />
          </div>

          <div>
            <label className="block font-medium text-foreground mb-1.5 flex items-center gap-1.5">
              <Globe className="size-3.5 text-muted-foreground" />
              {t("website_label")}
            </label>
            <input
              type="text"
              value={currentState.website}
              onChange={(e) =>
                setCurrentState((prev) => ({ ...prev, website: e.target.value }))
              }
              placeholder={t("website_placeholder")}
              className="w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00]"
            />
          </div>
        </div>
      </section>

      {/* Section 4: Description */}
      <section className="bg-card border border-border rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/60">
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <FileText className="size-4 text-muted-foreground" />
              {t("description_title")}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("description_subtitle")}
            </p>
          </div>

          <button
            type="button"
            onClick={handleImproveWithAI}
            disabled={isImprovingAI}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-card border border-border text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] disabled:opacity-60"
          >
            {isImprovingAI ? (
              <Loader2 className="size-3.5 animate-spin text-[#FF6B00]" />
            ) : (
              <Sparkles className="size-3.5 text-[#FF6B00]" />
            )}
            <span>{isImprovingAI ? t("improving_ai") : t("improve_with_ai")}</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <textarea
            rows={4}
            maxLength={750}
            value={currentState.description}
            onChange={(e) =>
              setCurrentState((prev) => ({ ...prev, description: e.target.value }))
            }
            className="w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] text-xs leading-relaxed"
          />

          <div className="flex justify-end text-[11px] text-muted-foreground">
            <span>
              {t("chars_counter", { current: currentState.description.length })}
            </span>
          </div>
        </div>
      </section>

      {/* Sticky Unsaved Changes Bar */}
      <AnimatePresence>
        {(hasChanges || justSaved) && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2 }}
            className="sticky bottom-0 left-0 right-0 z-20 mt-4 -mx-4 -mb-4 sm:-mx-5 sm:-mb-5 p-3.5 bg-card/95 backdrop-blur-md border-t border-border shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-center gap-2 text-foreground font-medium w-full sm:w-auto">
              {justSaved ? (
                <>
                  <CheckCircle2 className="size-4 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {t("saved_success")}
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="size-4 text-[#FF6B00]" />
                  <span>{t("unsaved_changes")}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {!justSaved && (
                <>
                  <button
                    type="button"
                    onClick={handleDiscard}
                    disabled={isSaving}
                    className="px-3 py-1.5 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {t("discard")}
                  </button>

                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#FF6B00]/90 text-white font-medium shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B00] focus-visible:ring-offset-2 disabled:opacity-50"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        <span>{t("saving")}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="size-3.5" />
                        <span>{t("save_to_google")}</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
