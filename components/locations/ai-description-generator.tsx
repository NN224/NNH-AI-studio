// components/locations/ai-description-generator.tsx
"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Loader2, Check, RotateCcw, Wand2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { generateDescription } from "@/app/actions/ai-description";
import { useServerAction } from "@/hooks/use-server-action";

type Tone = "professional" | "friendly" | "luxury";

interface AIDescriptionGeneratorProps {
  locationId: string;
  currentDescription: string;
  onApply: (description: string) => void;
  disabled?: boolean;
  canUseAI?: boolean;
  onUpgradeClick?: () => void;
}

// Tone options - translation keys
const toneOptions: {
  value: Tone;
  labelKey: string;
  emoji: string;
  descKey: string;
}[] = [
  {
    value: "professional",
    labelKey: "tone_professional",
    emoji: "💼",
    descKey: "tone_professional_desc",
  },
  {
    value: "friendly",
    labelKey: "tone_friendly",
    emoji: "😊",
    descKey: "tone_friendly_desc",
  },
  {
    value: "luxury",
    labelKey: "tone_luxury",
    emoji: "✨",
    descKey: "tone_luxury_desc",
  },
];

export function AIDescriptionGenerator({
  locationId,
  currentDescription: _currentDescription,
  onApply,
  disabled,
  canUseAI = true,
  onUpgradeClick,
}: AIDescriptionGeneratorProps) {
  const t = useTranslations("businessInfo");
  const [isOpen, setIsOpen] = useState(false);
  const [selectedTone, setSelectedTone] = useState<Tone>("professional");

  // ✅ NEW: Use Safe Action hook
  const { execute, isPending, data, error } = useServerAction(
    generateDescription,
    {
      showSuccessToast: false,
      showErrorToast: true,
    },
  );

  const handleGenerate = async () => {
    await execute({ locationId, tone: selectedTone });
  };

  const handleApply = () => {
    if (data?.description) {
      onApply(data.description);
      setIsOpen(false);
    }
  };

  const handleRegenerate = () => {
    handleGenerate();
  };

  // Show upgrade button if AI is not available
  if (!canUseAI) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onUpgradeClick}
        disabled={disabled}
        className="gap-1.5 text-xs text-zinc-400 hover:text-zinc-300"
      >
        <Lock className="h-3.5 w-3.5" />
        {t("upgrade_for_ai") || "Upgrade for AI"}
      </Button>
    );
  }

  return (
    <div className="relative">
      {/* Trigger Button */}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className={cn(
          "gap-1.5 text-xs transition-all",
          isOpen
            ? "bg-primary/10 text-primary"
            : "text-zinc-400 hover:text-primary hover:bg-primary/5",
        )}
      >
        <Sparkles className="h-3.5 w-3.5" />
        {t("ai_generate")}
      </Button>

      {/* Generator Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute right-0 top-full z-50 mt-2 w-72"
          >
            <div className="rounded-xl border border-white/10 bg-zinc-900/95 p-4 shadow-xl backdrop-blur-lg">
              {/* Tone Selection */}
              <div className="mb-4">
                <p className="mb-2 text-xs font-medium text-zinc-400">
                  {t("select_tone")}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {toneOptions.map((tone) => (
                    <button
                      key={tone.value}
                      type="button"
                      onClick={() => setSelectedTone(tone.value)}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-lg border p-2.5 text-center transition-all",
                        selectedTone === tone.value
                          ? "border-primary bg-primary/10 text-white"
                          : "border-white/5 bg-white/[0.02] text-zinc-400 hover:border-white/10 hover:bg-white/[0.04]",
                      )}
                    >
                      <span className="text-lg">{tone.emoji}</span>
                      <span className="text-xs font-medium">
                        {t(tone.labelKey)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate Button */}
              {!data?.description && (
                <Button
                  type="button"
                  onClick={handleGenerate}
                  disabled={isPending}
                  className="w-full gap-2 bg-primary text-white hover:bg-primary/90"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t("generating")}
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-4 w-4" />
                      {t("generate_description")}
                    </>
                  )}
                </Button>
              )}

              {/* Error State */}
              {error && (
                <div className="mt-3 rounded-lg bg-red-500/10 p-3 text-center text-sm text-red-400">
                  {error}
                </div>
              )}

              {/* Generated Description Preview */}
              {data?.description && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mt-4"
                >
                  <div className="mb-3 rounded-lg border border-white/10 bg-zinc-800/50 p-3">
                    <p className="text-sm leading-relaxed text-zinc-300">
                      {data.description}
                    </p>
                    <p className="mt-2 text-right text-xs text-zinc-500">
                      {t("characters_count", {
                        count: data.description.length,
                        max: 750,
                      })}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRegenerate}
                      disabled={isPending}
                      className="flex-1 gap-1.5 border-white/10 text-zinc-300 hover:bg-white/5"
                    >
                      <RotateCcw
                        className={cn(
                          "h-3.5 w-3.5",
                          isPending && "animate-spin",
                        )}
                      />
                      {t("regenerate")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleApply}
                      className="flex-1 gap-1.5 bg-emerald-600 text-white hover:bg-emerald-500"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {t("apply")}
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Close hint */}
              <p className="mt-3 text-center text-xs text-zinc-500">
                {t("close_hint")}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
