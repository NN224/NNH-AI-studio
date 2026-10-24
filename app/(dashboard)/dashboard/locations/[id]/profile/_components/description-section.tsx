"use client";

import { useState, useEffect } from "react";
import {
  FileText,
  Sparkles,
  AlertCircle,
  Loader2,
  Wand2,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SectionWrapper } from "./section-wrapper";
import { generateDescription } from "@/app/actions/ai-description";
import type { ProfileData } from "../hooks/use-profile-data";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { logError } from "@/lib/logger";

// ============================================================================
// Constants
// ============================================================================

const MAX_DESCRIPTION_LENGTH = 750;
const RECOMMENDED_MIN_LENGTH = 250;

const TONE_OPTIONS = [
  {
    value: "professional" as const,
    labelKey: "tone_professional",
    descriptionKey: "tone_professional_desc",
    icon: "💼",
  },
  {
    value: "friendly" as const,
    labelKey: "tone_friendly",
    descriptionKey: "tone_friendly_desc",
    icon: "😊",
  },
  {
    value: "luxury" as const,
    labelKey: "tone_luxury",
    descriptionKey: "tone_luxury_desc",
    icon: "✨",
  },
];

// ============================================================================
// AI hint box (tips in edit mode, suggestion in view mode)
// ============================================================================

interface AiHintProps {
  title: string;
  text: string;
  action?: React.ReactNode;
}

function AiHint({ title, text, action }: AiHintProps): React.JSX.Element {
  return (
    <Card size="compact" className="flex-row items-start gap-3 p-3">
      <div className="w-7 h-7 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
        <Sparkles className="w-3.5 h-3.5 text-muted-foreground" />
      </div>
      <div className="flex-1">
        <p className="text-foreground text-xs font-medium mb-0.5">{title}</p>
        <p className="text-muted-foreground text-2xs">{text}</p>
      </div>
      {action}
    </Card>
  );
}

// ============================================================================
// Component
// ============================================================================

interface DescriptionSectionProps {
  data: ProfileData;
  locationId: string;
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>;
  isUpdating: boolean;
  canOptimizeDescription?: boolean;
  onUpgradeClick?: () => void;
  disabled?: boolean;
}

export function DescriptionSection({
  data,
  locationId,
  onUpdate,
  isUpdating,
  canOptimizeDescription = true,
  onUpgradeClick,
  disabled,
}: DescriptionSectionProps): React.JSX.Element {
  const t = useTranslations("profile");
  const [isEditing, setIsEditing] = useState(false);
  const [description, setDescription] = useState(data.description ?? "");
  const [isGenerating, setIsGenerating] = useState(false);

  const descriptionValue = data.description ?? "";
  const descriptionLength = descriptionValue.length;
  const hasDescription = descriptionValue !== "";

  // Reset form when data changes
  useEffect((): void => {
    setDescription(data.description ?? "");
  }, [data.description]);

  // Calculate completion
  const isLongEnough = descriptionLength >= RECOMMENDED_MIN_LENGTH;
  const isComplete = hasDescription && isLongEnough;
  const percentage = !hasDescription ? 0 : isLongEnough ? 100 : 50;

  // Handle AI generation
  const handleGenerate = async (
    tone: "professional" | "friendly" | "luxury",
  ): Promise<void> => {
    setIsGenerating(true);
    try {
      const result = await generateDescription({ locationId, tone });
      const generatedDescription = result.data?.description ?? "";
      if (result.success && generatedDescription !== "") {
        setDescription(generatedDescription);
        toast.success(t("description_generated", { tone: t(`tone_${tone}`) }));
      } else {
        const errorMessage =
          result.error ?? t("failed_to_generate_description");
        toast.error(errorMessage);
      }
    } catch (error) {
      logError("Generate description error:", error);
      toast.error(t("failed_to_generate_description"));
    } finally {
      setIsGenerating(false);
    }
  };

  // Handle save
  const handleSave = async (): Promise<void> => {
    const trimmedDescription = description.trim();
    const success = await onUpdate({
      description: trimmedDescription !== "" ? trimmedDescription : null,
    });
    if (success) {
      setIsEditing(false);
    }
  };

  // Handle cancel
  const handleCancel = (): void => {
    setDescription(data.description ?? "");
    setIsEditing(false);
  };

  const charCount = description.length;
  const isOverLimit = charCount > MAX_DESCRIPTION_LENGTH;

  return (
    <SectionWrapper
      title={t("business_description")}
      subtitle={
        hasDescription
          ? t("characters_count", { count: descriptionLength })
          : t("not_set")
      }
      icon={FileText}
      isComplete={isComplete}
      percentage={percentage}
      isEditing={isEditing}
      disabled={disabled}
      canSave={!isOverLimit}
      onEdit={() => setIsEditing(true)}
      onCancel={handleCancel}
      onSave={handleSave}
      isSaving={isUpdating}
      editContent={
        <div className="space-y-3">
          {/* AI Generate Button */}
          <div className="flex items-center justify-between">
            <Label htmlFor="profile-description" className="text-xs">
              {t("description")}
            </Label>
            {canOptimizeDescription ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={isGenerating}
                    // shortcut: Radix asChild overwrites Button's data-slot; drop once Button spreads props first.
                    data-slot="button"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        {t("generating")}
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-3 h-3" />
                        {t("generate_with_ai")}
                      </>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  {TONE_OPTIONS.map((tone) => (
                    <DropdownMenuItem
                      key={tone.value}
                      onClick={() => {
                        void handleGenerate(tone.value);
                      }}
                      className="cursor-pointer"
                    >
                      <span className="me-2">{tone.icon}</span>
                      <div className="flex-1">
                        <p className="text-sm font-medium">
                          {t(tone.labelKey)}
                        </p>
                        <p className="text-2xs text-muted-foreground">
                          {t(tone.descriptionKey)}
                        </p>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button size="xs" variant="outline" onClick={onUpgradeClick}>
                <Lock className="w-3 h-3" />
                {t("upgrade_for_ai")}
              </Button>
            )}
          </div>

          {/* Textarea */}
          <Textarea
            id="profile-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("description_placeholder")}
            rows={6}
            className={cn("resize-none", isOverLimit && "border-destructive")}
            dir="auto"
            disabled={isGenerating}
          />

          {/* Character Count & Hints */}
          <div className="flex items-center justify-between">
            <span className="text-2xs text-muted-foreground">
              {charCount < RECOMMENDED_MIN_LENGTH && charCount > 0 && (
                <span className="text-warning">
                  {t("add_more_characters", {
                    count: RECOMMENDED_MIN_LENGTH - charCount,
                  })}
                </span>
              )}
            </span>
            <span
              className={cn(
                "text-2xs tabular-nums",
                isOverLimit ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {charCount}/{MAX_DESCRIPTION_LENGTH}
            </span>
          </div>

          <AiHint title={t("seo_tips")} text={t("seo_tips_description")} />
        </div>
      }
    >
      {/* View Mode Content */}
      {hasDescription ? (
        <div className="space-y-3">
          {/* Description Text */}
          <div className="bg-muted/50 rounded-xl p-4" dir="auto">
            <p className="text-foreground/80 text-sm leading-relaxed whitespace-pre-wrap">
              {descriptionValue}
            </p>
          </div>

          {/* Character Count */}
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="tabular-nums">
              📝 {descriptionLength}/{MAX_DESCRIPTION_LENGTH} {t("characters")}
            </span>
            {!isLongEnough && (
              <span className="text-warning flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {t("add_more_details_for_seo")}
              </span>
            )}
          </div>

          {/* AI Improvement Suggestion */}
          {descriptionLength < 400 && (
            <AiHint
              title={t("ai_suggestion")}
              text={t("ai_suggestion_description")}
              action={
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => setIsEditing(true)}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  {t("improve")}
                </Button>
              }
            />
          )}
        </div>
      ) : (
        /* Empty State */
        <div className="flex items-center gap-4 py-4">
          <AlertCircle className="h-5 w-5 text-warning shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-foreground font-medium">
              {t("no_description_added")}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("no_description_hint")}
            </p>
          </div>
        </div>
      )}
    </SectionWrapper>
  );
}
