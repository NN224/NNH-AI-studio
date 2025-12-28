"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { FileText, Loader2, Save, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { AIDescriptionGenerator } from "@/components/locations/ai-description-generator";

interface DescriptionEditSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  description: string;
  locationId: string;
  onSave: (description: string) => Promise<void>;
  isSaving?: boolean;
}

export function DescriptionEditSheet({
  open,
  onOpenChange,
  description,
  locationId,
  onSave,
  isSaving = false,
}: DescriptionEditSheetProps) {
  const [localDescription, setLocalDescription] = useState(description);

  // Reset state when sheet opens
  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setLocalDescription(description);
    }
    onOpenChange(newOpen);
  };

  const handleSave = async () => {
    await onSave(localDescription);
    onOpenChange(false);
  };

  const hasChanges = localDescription !== description;
  const charCount = localDescription.length;

  const getCharCountColor = () => {
    if (charCount === 0) return "text-zinc-500";
    if (charCount < 50) return "text-amber-500";
    if (charCount <= 700) return "text-emerald-500";
    if (charCount <= 740) return "text-yellow-500";
    return "text-red-500";
  };

  const getCharCountMessage = () => {
    if (charCount === 0) return "Add a description to improve your local SEO";
    if (charCount < 50) return "⚠️ Too short - aim for at least 50 characters";
    if (charCount <= 700) return "✓ Good length";
    if (charCount <= 740) return "⚠️ Getting close to the limit";
    return "⚠️ Almost at maximum length";
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="bg-zinc-900 border-zinc-800 w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="text-white flex items-center gap-2">
            <FileText className="h-5 w-5 text-zinc-400" />
            Business Description
          </SheetTitle>
          <SheetDescription className="text-zinc-400">
            Tell customers about your business
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          {/* AI Generator */}
          <div className="flex justify-end">
            <AIDescriptionGenerator
              locationId={locationId}
              currentDescription={localDescription}
              onApply={(desc) => setLocalDescription(desc)}
            />
          </div>

          {/* Description Textarea */}
          <div className="space-y-2">
            <Textarea
              placeholder="Describe what makes your business special, the services you offer, and why customers should choose you..."
              value={localDescription}
              onChange={(e) => setLocalDescription(e.target.value)}
              className={cn(
                "min-h-[200px] resize-none bg-zinc-800/50 border-zinc-700 text-white placeholder:text-zinc-600",
                charCount > 700 && "border-yellow-500/50",
                charCount > 740 && "border-red-500/50"
              )}
            />
            <div className="flex items-center justify-between">
              <p className={cn("text-xs", getCharCountColor())}>
                {getCharCountMessage()}
              </p>
              <span className={cn("text-sm tabular-nums", getCharCountColor())}>
                {charCount}/750
              </span>
            </div>
          </div>

          {/* Tips */}
          <div className="rounded-lg bg-zinc-800/30 p-4">
            <h4 className="text-sm font-medium text-zinc-300 mb-2">💡 Tips for a great description</h4>
            <ul className="text-sm text-zinc-500 space-y-1">
              <li>• Include your main products or services</li>
              <li>• Mention what makes you unique</li>
              <li>• Add your location for local SEO</li>
              <li>• Include a call-to-action</li>
            </ul>
          </div>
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
