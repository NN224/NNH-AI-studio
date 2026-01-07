"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
  Phone,
  Globe,
  Loader2,
  Save,
  Building2,
  Tag,
  FileText,
  Sparkles,
  Lock,
  Plus,
  X,
  Lightbulb,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { CategorySearch } from "@/components/locations/category-search";
import { useServerAction } from "@/hooks/use-server-action";
import { generateDescription } from "@/app/actions/ai-description";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// Tips Bubble Component
function TipsBubble({ tips }: { tips: { best: string[]; risks: string[] } }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="ml-auto p-1 rounded-full hover:bg-amber-500/10 transition-colors group"
        >
          <Lightbulb className="h-3.5 w-3.5 text-amber-500 group-hover:text-amber-400" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="left"
        align="start"
        sideOffset={10}
        className="w-72 p-3 bg-zinc-900 border-zinc-700 shadow-xl"
      >
        <div className="space-y-3">
          {/* Best Practices */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">
              Best Practices
            </p>
            {tips.best.map((tip, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3 w-3 text-emerald-400 mt-0.5 shrink-0" />
                <p className="text-xs text-zinc-300 leading-relaxed">{tip}</p>
              </div>
            ))}
          </div>
          {/* Risks */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider">
              Avoid
            </p>
            {tips.risks.map((tip, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <AlertTriangle className="h-3 w-3 text-amber-400 mt-0.5 shrink-0" />
                <p className="text-xs text-zinc-300 leading-relaxed">{tip}</p>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Tips data for each field
const fieldTips = {
  primaryCategory: {
    best: [
      "Choose the most specific category for your main service",
      "Primary category has the biggest impact on rankings",
    ],
    risks: ["Avoid generic categories - be specific"],
  },
  additionalCategories: {
    best: ["Add 2-5 relevant secondary service categories"],
    risks: ["Don't add unrelated categories - hurts ranking"],
  },
  phone: {
    best: [
      "Use a local number for better local visibility",
      "Keep consistent across all listings (NAP)",
    ],
    risks: ["Avoid call tracking numbers"],
  },
  website: {
    best: [
      "Use HTTPS for security & better rankings",
      "Link to mobile-friendly page with contact info",
    ],
    risks: ["Don't link to social media instead of website"],
  },
  description: {
    best: [
      "Write 250-750 chars with natural keywords",
      "Highlight what makes you unique",
    ],
    risks: ["No keyword stuffing or promotional URLs"],
  },
};

interface CategoryData {
  displayName: string;
  categoryId: string;
}

interface BasicInfoEditSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  businessName: string;
  primaryCategory: CategoryData | null;
  additionalCategories: CategoryData[] | null;
  phone: string;
  website: string;
  description: string;
  locationId: string;
  regionCode?: string;
  onSave: (data: {
    phone: string;
    website: string;
    description: string;
    primaryCategory?: CategoryData | null;
    additionalCategories?: CategoryData[] | null;
  }) => Promise<void>;
  isSaving?: boolean;
}

export function BasicInfoEditSheet({
  open,
  onOpenChange,
  businessName,
  primaryCategory,
  additionalCategories,
  phone,
  website,
  description,
  locationId,
  regionCode = "AE",
  onSave,
  isSaving = false,
}: BasicInfoEditSheetProps) {
  const [localPhone, setLocalPhone] = useState(phone || "");
  const [localWebsite, setLocalWebsite] = useState(website || "");
  const [localDescription, setLocalDescription] = useState(description || "");
  const [localPrimaryCategory, setLocalPrimaryCategory] =
    useState<CategoryData | null>(primaryCategory);
  const [localAdditionalCategories, setLocalAdditionalCategories] = useState<
    CategoryData[]
  >(additionalCategories || []);
  const [errors, setErrors] = useState<{
    phone?: string;
    website?: string;
    description?: string;
  }>({});

  // Use Server Action for AI description generation
  const { execute: executeGenerateDescription, isPending: isGenerating } =
    useServerAction(generateDescription, {
      showSuccessToast: false,
      showErrorToast: true,
      onSuccess: (data) => {
        if (data.description) {
          setLocalDescription(data.description);
        }
      },
    });

  // Reset state when sheet opens
  useEffect(() => {
    if (open) {
      setLocalPhone(phone || "");
      setLocalWebsite(website || "");
      setLocalDescription(description || "");
      setLocalPrimaryCategory(primaryCategory);
      setLocalAdditionalCategories(additionalCategories || []);
      setErrors({});
    }
  }, [
    open,
    phone,
    website,
    description,
    primaryCategory,
    additionalCategories,
  ]);

  const validate = () => {
    const newErrors: {
      phone?: string;
      website?: string;
      description?: string;
    } = {};

    if (localPhone && !/^\+?[\d\s\-()]{7,20}$/.test(localPhone)) {
      newErrors.phone = "Please enter a valid phone number";
    }

    if (localWebsite && !/^https?:\/\/.+/.test(localWebsite)) {
      newErrors.website =
        "Please enter a valid URL starting with http:// or https://";
    }

    if (localDescription && localDescription.length > 750) {
      newErrors.description = "Description must be 750 characters or less";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;

    await onSave({
      phone: localPhone,
      website: localWebsite,
      description: localDescription,
      primaryCategory: localPrimaryCategory,
      additionalCategories: localAdditionalCategories,
    });
    onOpenChange(false);
  };

  // AI Generate Description using Server Action
  const handleGenerateDescription = async () => {
    await executeGenerateDescription({ locationId, tone: "professional" });
  };

  // Check if categories changed
  const categoriesChanged =
    localPrimaryCategory?.categoryId !== primaryCategory?.categoryId ||
    JSON.stringify(
      localAdditionalCategories.map((c) => c.categoryId).sort(),
    ) !==
      JSON.stringify(
        (additionalCategories || []).map((c) => c.categoryId).sort(),
      );

  const hasChanges =
    localPhone !== (phone || "") ||
    localWebsite !== (website || "") ||
    localDescription !== (description || "") ||
    categoriesChanged;

  // Handle adding additional category
  const handleAddAdditionalCategory = (category: CategoryData | null) => {
    if (!category) return;
    if (localAdditionalCategories.length >= 9) return;
    if (
      localAdditionalCategories.some(
        (c) => c.categoryId === category.categoryId,
      )
    )
      return;
    setLocalAdditionalCategories([...localAdditionalCategories, category]);
  };

  // Handle removing additional category
  const handleRemoveAdditionalCategory = (categoryId: string) => {
    setLocalAdditionalCategories(
      localAdditionalCategories.filter((c) => c.categoryId !== categoryId),
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="bg-zinc-900 border-zinc-800 w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-white">Basic Information</SheetTitle>
          <SheetDescription className="text-zinc-400">
            View and update your business details
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Business Name - Read Only */}
          <div className="space-y-2">
            <Label className="text-zinc-300 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-zinc-500" />
              Business Name
              <Lock className="h-3 w-3 text-zinc-600 ml-auto" />
            </Label>
            <div className="h-12 px-3 flex items-center bg-zinc-800/30 border border-zinc-800 rounded-md text-zinc-400">
              {businessName}
            </div>
            <p className="text-xs text-zinc-600">
              Business name is managed through Google Business Profile
            </p>
          </div>

          {/* Primary Category - Editable */}
          <div className="space-y-2">
            <Label className="text-zinc-300 flex items-center gap-2">
              <Tag className="h-4 w-4 text-zinc-500" />
              Primary Category
              <TipsBubble tips={fieldTips.primaryCategory} />
            </Label>
            <CategorySearch
              value={localPrimaryCategory}
              onChange={setLocalPrimaryCategory}
              regionCode={regionCode}
              languageCode="en"
            />
            <p className="text-xs text-zinc-500">
              Select the main category that best describes your business
            </p>
          </div>

          {/* Additional Categories */}
          <div className="space-y-2">
            <Label className="text-zinc-300 flex items-center gap-2">
              <Plus className="h-4 w-4 text-zinc-500" />
              Additional Categories
              <span className="text-xs text-zinc-600 ml-auto mr-1">
                {localAdditionalCategories.length}/9
              </span>
              <TipsBubble tips={fieldTips.additionalCategories} />
            </Label>

            {/* Selected additional categories */}
            {localAdditionalCategories.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {localAdditionalCategories.map((cat) => (
                  <span
                    key={cat.categoryId}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-zinc-800 border border-zinc-700 rounded-md text-xs text-zinc-300"
                  >
                    {cat.displayName}
                    <button
                      type="button"
                      onClick={() =>
                        handleRemoveAdditionalCategory(cat.categoryId)
                      }
                      className="ml-1 text-zinc-500 hover:text-red-400 transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {localAdditionalCategories.length < 9 && (
              <CategorySearch
                value={null}
                onChange={handleAddAdditionalCategory}
                regionCode={regionCode}
                languageCode="en"
              />
            )}
            <p className="text-xs text-zinc-500">
              Add up to 9 additional categories to describe your services
            </p>
          </div>

          <hr className="border-zinc-800" />

          {/* Phone */}
          <div className="space-y-2">
            <Label
              htmlFor="phone"
              className="text-zinc-300 flex items-center gap-2"
            >
              <Phone className="h-4 w-4 text-zinc-500" />
              Phone Number
              <TipsBubble tips={fieldTips.phone} />
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder="+971 50 123 4567"
              value={localPhone}
              onChange={(e) => setLocalPhone(e.target.value)}
              className={cn(
                "h-12 bg-zinc-800/50 border-zinc-700 text-white placeholder:text-zinc-600",
                errors.phone && "border-red-500",
              )}
            />
            {errors.phone && (
              <p className="text-xs text-red-400">{errors.phone}</p>
            )}
            <p className="text-xs text-zinc-500">
              Include country code for international calls
            </p>
          </div>

          {/* Website */}
          <div className="space-y-2">
            <Label
              htmlFor="website"
              className="text-zinc-300 flex items-center gap-2"
            >
              <Globe className="h-4 w-4 text-zinc-500" />
              Website URL
              <TipsBubble tips={fieldTips.website} />
            </Label>
            <Input
              id="website"
              type="url"
              placeholder="https://example.com"
              value={localWebsite}
              onChange={(e) => setLocalWebsite(e.target.value)}
              className={cn(
                "h-12 bg-zinc-800/50 border-zinc-700 text-white placeholder:text-zinc-600",
                errors.website && "border-red-500",
              )}
            />
            {errors.website && (
              <p className="text-xs text-red-400">{errors.website}</p>
            )}
            <p className="text-xs text-zinc-500">
              Your business website or booking page
            </p>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="description"
                className="text-zinc-300 flex items-center gap-2"
              >
                <FileText className="h-4 w-4 text-zinc-500" />
                Description
                <TipsBubble tips={fieldTips.description} />
              </Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleGenerateDescription}
                isLoading={isGenerating}
                loadingText="Generating..."
                className="h-7 text-xs text-orange-500 hover:text-orange-400 hover:bg-orange-500/10"
              >
                <Sparkles className="h-3 w-3 mr-1" />
                AI Generate
              </Button>
            </div>
            <Textarea
              id="description"
              placeholder="Tell customers about your business..."
              value={localDescription}
              onChange={(e) => setLocalDescription(e.target.value)}
              rows={5}
              className={cn(
                "bg-zinc-800/50 border-zinc-700 text-white placeholder:text-zinc-600 resize-none",
                errors.description && "border-red-500",
              )}
            />
            {errors.description && (
              <p className="text-xs text-red-400">{errors.description}</p>
            )}
            <div className="flex items-center justify-between">
              <p className="text-xs text-zinc-500">
                Describe your products, services, and what makes you unique
              </p>
              <span
                className={cn(
                  "text-xs",
                  (localDescription?.length || 0) > 750
                    ? "text-red-400"
                    : "text-zinc-500",
                )}
              >
                {localDescription?.length || 0}/750
              </span>
            </div>
          </div>
        </div>

        <SheetFooter className="mt-8 gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!hasChanges}
            isLoading={isSaving}
            loadingText="Saving..."
            className="flex-1 bg-orange-500 text-black hover:bg-orange-400"
          >
            <Save className="mr-2 h-4 w-4" />
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// Keep the old export name for backward compatibility
export { BasicInfoEditSheet as ContactEditSheet };
