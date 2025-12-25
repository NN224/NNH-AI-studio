// components/locations/ai-description-generator.tsx
"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Loader2, Check, RotateCcw, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { 
  generateDescriptionAction, 
  generateDescriptionVariationsAction 
} from "@/app/actions/ai-description";

type Tone = "professional" | "friendly" | "luxury";

interface AIDescriptionGeneratorProps {
  locationId: string;
  currentDescription: string;
  onApply: (description: string) => void;
  disabled?: boolean;
}

const toneOptions: { value: Tone; label: string; emoji: string; description: string }[] = [
  { 
    value: "professional", 
    label: "Professional", 
    emoji: "💼",
    description: "Trustworthy & informative"
  },
  { 
    value: "friendly", 
    label: "Friendly", 
    emoji: "😊",
    description: "Warm & approachable"
  },
  { 
    value: "luxury", 
    label: "Luxury", 
    emoji: "✨",
    description: "Elegant & sophisticated"
  },
];

export function AIDescriptionGenerator({
  locationId,
  currentDescription,
  onApply,
  disabled,
}: AIDescriptionGeneratorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedTone, setSelectedTone] = useState<Tone>("professional");
  const [generatedDescription, setGeneratedDescription] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    setGeneratedDescription(null);

    try {
      const result = await generateDescriptionAction(locationId, selectedTone);
      
      if (result.success && result.description) {
        setGeneratedDescription(result.description);
      } else {
        setError(result.error || "Failed to generate description");
      }
    } catch (err) {
      setError("An unexpected error occurred");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApply = () => {
    if (generatedDescription) {
      onApply(generatedDescription);
      setIsOpen(false);
      setGeneratedDescription(null);
    }
  };

  const handleRegenerate = () => {
    handleGenerate();
  };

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
            : "text-zinc-400 hover:text-primary hover:bg-primary/5"
        )}
      >
        <Sparkles className="h-3.5 w-3.5" />
        AI Generate
      </Button>

      {/* Generator Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute left-0 right-0 top-full z-50 mt-2"
          >
            <div className="rounded-xl border border-white/10 bg-zinc-900/95 p-4 shadow-xl backdrop-blur-lg">
              {/* Tone Selection */}
              <div className="mb-4">
                <p className="mb-2 text-xs font-medium text-zinc-400">Select Tone</p>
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
                          : "border-white/5 bg-white/[0.02] text-zinc-400 hover:border-white/10 hover:bg-white/[0.04]"
                      )}
                    >
                      <span className="text-lg">{tone.emoji}</span>
                      <span className="text-xs font-medium">{tone.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate Button */}
              {!generatedDescription && (
                <Button
                  type="button"
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="w-full gap-2 bg-primary text-white hover:bg-primary/90"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-4 w-4" />
                      Generate Description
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
              {generatedDescription && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="mt-4"
                >
                  <div className="mb-3 rounded-lg border border-white/10 bg-zinc-800/50 p-3">
                    <p className="text-sm leading-relaxed text-zinc-300">
                      {generatedDescription}
                    </p>
                    <p className="mt-2 text-right text-xs text-zinc-500">
                      {generatedDescription.length}/750 characters
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRegenerate}
                      disabled={isGenerating}
                      className="flex-1 gap-1.5 border-white/10 text-zinc-300 hover:bg-white/5"
                    >
                      <RotateCcw className={cn("h-3.5 w-3.5", isGenerating && "animate-spin")} />
                      Regenerate
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleApply}
                      className="flex-1 gap-1.5 bg-emerald-600 text-white hover:bg-emerald-500"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Apply
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Close hint */}
              <p className="mt-3 text-center text-xs text-zinc-500">
                Click outside or press Escape to close
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
