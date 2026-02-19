"use client";

import type React from "react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  Sparkles,
  FileText,
  Link2,
  Image as ImageIcon,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  type ProfileScoreResult,
  type ProfileSection,
  type ProfileImprovement,
  getStatusLabel,
  getStatusColor,
} from "@/lib/profile/score-calculator";

// ============================================================================
// Profile Score Hero
// ============================================================================

interface ProfileScoreHeroProps {
  score: ProfileScoreResult;
  locationName: string;
}

export function ProfileScoreHero({
  score,
  locationName: _locationName,
}: ProfileScoreHeroProps): React.ReactElement {
  const t = useTranslations("profileAudit");
  const circumference = 2 * Math.PI * 40; // radius = 40
  const strokeDashoffset =
    circumference - (score.percentage / 100) * circumference;

  const getScoreStrokeColor = (): string => {
    if (score.percentage >= 90) return "#10B981"; // success
    if (score.percentage >= 70) return "#FF6B00"; // primary
    if (score.percentage >= 50) return "#F59E0B"; // warning
    return "#EF4444"; // destructive
  };

  const getHeroGradient = (): string => {
    if (score.percentage >= 90) return "from-success/10 via-card to-card";
    if (score.percentage >= 70) return "from-primary/10 via-card to-card";
    if (score.percentage >= 50) return "from-warning/10 via-card to-card";
    return "from-destructive/10 via-card to-card";
  };

  const getGlowColor = (): string => {
    if (score.percentage >= 90) return "bg-success/10";
    if (score.percentage >= 70) return "bg-primary/10";
    if (score.percentage >= 50) return "bg-warning/10";
    return "bg-destructive/10";
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-orange-500 p-5 mb-5",
        `bg-gradient-to-r ${getHeroGradient()}`,
      )}
    >
      {/* Background Glow */}
      <div
        className={cn(
          "absolute top-0 right-0 w-48 h-48 rounded-full blur-3xl",
          getGlowColor(),
        )}
      />

      <div className="relative flex items-center justify-between">
        {/* Left Side - Score Circle & Info */}
        <div className="flex items-center gap-5">
          {/* Circular Score */}
          <div className="relative">
            <div className="w-24 h-24 relative">
              <svg className="w-24 h-24 transform -rotate-90">
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="none"
                  className="text-muted"
                />
                <circle
                  cx="48"
                  cy="48"
                  r="40"
                  stroke={getScoreStrokeColor()}
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-foreground">
                  {score.percentage}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {t("score")}
                </span>
              </div>
            </div>
          </div>

          {/* Score Info */}
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-xl font-bold text-foreground">
                {score.status === "excellent"
                  ? t("status_excellent")
                  : score.status === "good"
                    ? t("status_good")
                    : score.status === "needs_work"
                      ? t("status_needs_attention")
                      : t("status_needs_work")}
              </h2>
              <span
                className={cn(
                  "px-2 py-0.5 text-xs font-medium rounded-full",
                  getStatusColor(score.status),
                )}
              >
                {getStatusLabel(score.status)}
              </span>
            </div>
            <p className="text-muted-foreground text-sm mb-3">
              {score.improvements.length === 0
                ? t("fully_optimized")
                : t("improvements_to_boost", {
                    count: score.improvements.length,
                  })}
            </p>

            {/* Quick Stats */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-success" />
                <span className="text-foreground/80 text-xs">
                  {t("sections_complete", {
                    count: score.stats.completedFields,
                  })}
                </span>
              </div>
              {score.improvements.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-warning" />
                  <span className="text-foreground/80 text-xs">
                    {t("improvements_suggested", {
                      count: score.improvements.length,
                    })}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-info" />
                <span className="text-foreground/80 text-xs">
                  {t("social_connected", {
                    connected: score.stats.socialConnected,
                    total: score.stats.socialTotal,
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Section Scores */}
        <div className="flex items-center gap-3">
          {score.sections.slice(0, 4).map((section) => (
            <SectionScoreCard key={section.id} section={section} t={t} />
          ))}
        </div>
      </div>
    </div>
  );
}

function SectionScoreCard({
  section,
  t,
}: {
  section: ProfileSection;
  t: (key: string) => string;
}): React.ReactElement {
  const percentage = Math.round((section.score / section.maxScore) * 100);

  const getColor = (): string => {
    if (percentage >= 90) return "text-success";
    if (percentage >= 70) return "text-primary";
    if (percentage >= 50) return "text-warning";
    return "text-destructive";
  };

  const getSectionLabel = (): string => {
    switch (section.id) {
      case "basic-info":
        return t("section_basic_info");
      case "location":
        return t("section_location");
      case "description":
        return t("section_description");
      case "branding":
        return t("section_branding");
      case "social":
        return t("section_social");
      default:
        return section.name;
    }
  };

  return (
    <div className="text-center px-4 py-2 bg-card/50 rounded-xl border border-white/5">
      <p className={cn("text-lg font-bold", getColor())}>{percentage}%</p>
      <p className="text-[10px] text-muted-foreground">{getSectionLabel()}</p>
    </div>
  );
}

// ============================================================================
// Suggested Improvements
// ============================================================================

interface ProfileImprovementsProps {
  improvements: ProfileImprovement[];
  onAction: (improvement: ProfileImprovement) => void;
}

export function ProfileImprovements({
  improvements,
  onAction,
}: ProfileImprovementsProps): React.ReactElement | null {
  const t = useTranslations("profileAudit");
  if (improvements.length === 0) return null;

  // Show max 2 improvements
  const displayedImprovements = improvements.slice(0, 2);

  return (
    <div className="mb-5">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 bg-warning/20 rounded-lg flex items-center justify-center">
          <AlertTriangle className="w-3.5 h-3.5 text-warning" />
        </div>
        <h3 className="text-foreground font-semibold text-sm">
          {t("suggested_improvements")}
        </h3>
        <span className="px-1.5 py-0.5 bg-warning/20 text-warning text-[10px] font-medium rounded">
          {t("items_count", { count: improvements.length })}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {displayedImprovements.map((improvement) => (
          <ImprovementCard
            key={improvement.id}
            improvement={improvement}
            onAction={onAction}
            t={t}
          />
        ))}
      </div>
    </div>
  );
}

function ImprovementCard({
  improvement,
  onAction,
  t,
}: {
  improvement: ProfileImprovement;
  onAction: (improvement: ProfileImprovement) => void;
  t: (key: string, values?: Record<string, string | number>) => string;
}): React.ReactElement {
  const getIcon = (): typeof FileText => {
    switch (improvement.field) {
      case "description":
        return FileText;
      case "socialProfiles":
        return Link2;
      case "logo":
      case "cover":
        return ImageIcon;
      default:
        return Sparkles;
    }
  };

  const Icon = getIcon();

  const getPriorityBadge = (): string => {
    switch (improvement.priority) {
      case "high":
        return "bg-destructive/20 text-destructive";
      case "medium":
        return "bg-warning/20 text-warning";
      case "low":
        return "bg-muted text-muted-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getProgressPercentage = (): number => {
    if (
      (improvement.currentValue ?? "") !== "" &&
      (improvement.targetValue ?? "") !== ""
    ) {
      return Math.min(
        100,
        Math.round(
          (Number(improvement.currentValue) / Number(improvement.targetValue)) *
            100,
        ),
      );
    }
    return 0;
  };

  return (
    <div
      className="bg-warning/5 border border-warning/20 rounded-xl p-4 hover:bg-warning/10 transition-colors cursor-pointer group"
      onClick={() => onAction(improvement)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-warning/20 rounded-lg flex items-center justify-center">
            <Icon className="w-4 h-4 text-warning" />
          </div>
          <div>
            <p className="text-foreground text-sm font-medium">
              {improvement.title}
            </p>
            <p className="text-warning/70 text-xs">
              {t("points_if_fixed", { points: improvement.points })}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "px-2 py-0.5 text-[10px] rounded-full capitalize",
            getPriorityBadge(),
          )}
        >
          {improvement.priority}
        </span>
      </div>

      <p className="text-muted-foreground text-xs mb-3">
        {improvement.description}
      </p>

      <div className="flex items-center justify-between">
        {improvement.currentValue !== null &&
        improvement.currentValue !== undefined &&
        improvement.currentValue !== "" &&
        improvement.targetValue !== null &&
        improvement.targetValue !== undefined &&
        improvement.targetValue !== "" ? (
          <div className="flex items-center gap-2">
            <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-warning rounded-full transition-all"
                style={{ width: `${getProgressPercentage()}%` }}
              />
            </div>
            <span className="text-muted-foreground text-[10px]">
              {improvement.currentValue}/{improvement.targetValue}
            </span>
          </div>
        ) : (
          <div />
        )}

        <button className="flex items-center gap-1 text-warning text-xs font-medium group-hover:text-warning/80">
          {improvement.actionType === "improve"
            ? t("fix_with_ai")
            : t("add_now")}
          <ChevronDown className="w-3 h-3 rotate-[-90deg]" />
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// Profile Accordion Sections
// ============================================================================

interface ProfileAccordionProps {
  sections: ProfileSection[];
  children: (
    sectionId: string,
    isOpen: boolean,
    toggle: () => void,
  ) => React.ReactNode;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- Reserved for future accordion UI
function ProfileAccordion({
  sections,
  children,
}: ProfileAccordionProps): React.ReactElement {
  const t = useTranslations("profileAudit");
  // Open sections that need improvement by default
  const [openSections, setOpenSections] = useState<Set<string>>(() => {
    const initialOpen = new Set<string>();
    sections.forEach((section) => {
      if (section.status !== "complete") {
        initialOpen.add(section.id);
      }
    });
    return initialOpen;
  });

  const toggle = (sectionId: string): void => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  };

  // Separate complete and incomplete sections
  const incompleteSections = sections.filter((s) => s.status !== "complete");
  const completeSections = sections.filter((s) => s.status === "complete");

  return (
    <div className="space-y-5">
      {/* Incomplete Sections First */}
      {incompleteSections.length > 0 ? (
        <div className="space-y-3">
          {incompleteSections.map((section) =>
            children(section.id, openSections.has(section.id), () =>
              toggle(section.id),
            ),
          )}
        </div>
      ) : null}

      {/* Complete Sections */}
      {completeSections.length > 0 ? (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 bg-success/20 rounded-lg flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5 text-success" />
            </div>
            <h3 className="text-foreground font-semibold text-sm">
              {t("complete_sections")}
            </h3>
            <span className="px-1.5 py-0.5 bg-success/20 text-success text-[10px] font-medium rounded">
              {t("all_good")}
            </span>
          </div>
          <div className="space-y-3">
            {completeSections.map((section) =>
              children(section.id, openSections.has(section.id), () =>
                toggle(section.id),
              ),
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ============================================================================
// Accordion Section Header
// ============================================================================

interface AccordionSectionHeaderProps {
  section: ProfileSection;
  isOpen: boolean;
  onToggle: () => void;
  subtitle?: string;
  preview?: React.ReactNode;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- Reserved for future accordion UI
function AccordionSectionHeader({
  section,
  isOpen,
  onToggle,
  subtitle,
  preview,
}: AccordionSectionHeaderProps): React.ReactElement {
  const t = useTranslations("profileAudit");
  const percentage = Math.round((section.score / section.maxScore) * 100);

  const getStatusIcon = (): React.ReactElement => {
    if (section.status === "complete") {
      return <CheckCircle2 className="w-4 h-4 text-success" />;
    }
    return <AlertTriangle className="w-4 h-4 text-warning" />;
  };

  const getStatusBg = (): string => {
    if (section.status === "complete") return "bg-success/20";
    return "bg-warning/20";
  };

  const getBorderColor = (): string => {
    if (section.status === "complete") return "border-white/10";
    return "border-warning/20";
  };

  const getPercentageColor = (): string => {
    if (percentage >= 90) return "text-success";
    if (percentage >= 70) return "text-primary";
    if (percentage >= 50) return "text-warning";
    return "text-destructive";
  };

  return (
    <div
      className={cn(
        "bg-card/50 border rounded-xl overflow-hidden",
        getBorderColor(),
      )}
    >
      <button
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-card/80 transition-colors"
        onClick={() => void onToggle()}
      >
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center",
              getStatusBg(),
            )}
          >
            {getStatusIcon()}
          </div>
          <div className="text-left">
            <p className="text-foreground text-sm font-medium">
              {section.name}
            </p>
            <p
              className={cn(
                "text-xs",
                section.status === "complete"
                  ? "text-muted-foreground"
                  : "text-warning",
              )}
            >
              {(subtitle ?? "") !== ""
                ? subtitle
                : section.status === "complete"
                  ? t("all_fields_complete")
                  : t("improvements_suggested", {
                      count: section.improvements.length,
                    })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {preview}
          <span className={cn("text-xs font-medium", getPercentageColor())}>
            {percentage}%
          </span>
          <ChevronDown
            className={cn(
              "w-4 h-4 text-muted-foreground transition-transform",
              isOpen === true ? "rotate-180" : undefined,
            )}
          />
        </div>
      </button>
    </div>
  );
}

// ============================================================================
// Accordion Section Content Wrapper
// ============================================================================

interface AccordionSectionContentProps {
  isOpen: boolean;
  children: React.ReactNode;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- Reserved for future accordion UI
function AccordionSectionContent({
  isOpen,
  children,
}: AccordionSectionContentProps): React.ReactElement | null {
  if (isOpen !== true) return null;

  return (
    <div className="px-4 pb-4 border-t border-white/5 animate-accordion-down">
      <div className="pt-4">{children}</div>
    </div>
  );
}
