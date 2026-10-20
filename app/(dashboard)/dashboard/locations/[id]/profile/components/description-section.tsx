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
            <Label className="text-xs text-muted-foreground">
              {t("description")}
            </Label>
            {canOptimizeDescription ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isGenerating}
                    className="h-7 text-xs bg-purple-500/10 border-purple-500/30 text-purple-400 hover:bg-purple-500/20 hover:text-purple-300"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-3 h-3 me-1.5 animate-spin" />
                        {t("generating")}
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-3 h-3 me-1.5" />
                        {t("generate_with_ai")}
                      </>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-48 bg-zinc-900 border-zinc-700"
                >
                  {TONE_OPTIONS.map((tone) => (
                    <DropdownMenuItem
                      key={tone.value}
                      onClick={() => {
                        void handleGenerate(tone.value);
                      }}
                      className="cursor-pointer text-zinc-300 hover:text-white focus:text-white"
                    >
                      <span className="me-2">{tone.icon}</span>
                      <div className="flex-1">
                        <p className="text-sm font-medium">
                          {t(tone.labelKey)}
                        </p>
                        <p className="text-[10px] text-zinc-500">
                          {t(tone.descriptionKey)}
                        </p>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={onUpgradeClick}
                className="h-7 text-xs border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 hover:text-amber-300"
              >
                <Lock className="w-3 h-3 me-1.5" />
                {t("upgrade_for_ai")}
              </Button>
            )}
          </div>

          {/* Textarea */}
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t("description_placeholder")}
            rows={6}
            className={cn(
              "bg-zinc-900 border-white/10 resize-none",
              isOverLimit && "border-destructive",
            )}
            dir="auto"
            disabled={isGenerating}
          />

          {/* Character Count & Hints */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">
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
                "text-[10px]",
                isOverLimit ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {charCount}/{MAX_DESCRIPTION_LENGTH}
            </span>
          </div>

          {/* AI Tips */}
          <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg">
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 bg-purple-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              </div>
              <div className="flex-1">
                <p className="text-foreground text-xs font-medium mb-0.5">
                  {t("seo_tips")}
                </p>
                <p className="text-muted-foreground text-[10px]">
                  {t("seo_tips_description")}
                </p>
              </div>
            </div>
          </div>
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
            <span>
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
            <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                </div>
                <div className="flex-1">
                  <p className="text-foreground text-xs font-medium mb-1">
                    {t("ai_suggestion")}
                  </p>
                  <p className="text-muted-foreground text-[10px]">
                    {t("ai_suggestion_description")}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => setIsEditing(true)}
                  className="bg-purple-500 hover:bg-purple-600 text-white text-xs"
                >
                  <Wand2 className="w-3.5 h-3.5 me-1" />
                  {t("improve")}
                </Button>
              </div>
            </div>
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
