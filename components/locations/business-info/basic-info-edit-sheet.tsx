"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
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
function TipsBubble({
  tipKeys,
  t,
}: {
  tipKeys: { best: string[]; risks: string[] };
  t: (key: string) => string;
}) {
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
              {t("best_practices")}
            </p>
            {tipKeys.best.map((tipKey, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <CheckCircle2 className="h-3 w-3 text-emerald-400 mt-0.5 shrink-0" />
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {t(tipKey)}
                </p>
              </div>
            ))}
          </div>
          {/* Risks */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider">
              {t("avoid")}
            </p>
            {tipKeys.risks.map((tipKey, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <AlertTriangle className="h-3 w-3 text-amber-400 mt-0.5 shrink-0" />
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {t(tipKey)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Tips data for each field - translation keys
const fieldTipsKeys = {
  primaryCategory: {
    best: ["tip_primary_specific", "tip_primary_impact"],
    risks: ["tip_primary_avoid_generic"],
  },
  additionalCategories: {
    best: ["tip_additional_2_5"],
    risks: ["tip_additional_avoid_unrelated"],
  },
  phone: {
    best: ["tip_phone_local", "tip_phone_consistent"],
    risks: ["tip_phone_avoid_tracking"],
  },
  website: {
    best: ["tip_website_https", "tip_website_mobile"],
    risks: ["tip_website_avoid_social"],
  },
  description: {
    best: ["tip_desc_length", "tip_desc_unique"],
    risks: ["tip_desc_avoid_stuffing"],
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
  const t = useTranslations("businessInfo");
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
      newErrors.phone = t("error_invalid_phone");
    }

    if (localWebsite && !/^https?:\/\/.+/.test(localWebsite)) {
      newErrors.website = t("error_invalid_url");
    }

    if (localDescription && localDescription.length > 750) {
      newErrors.description = t("error_description_too_long");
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
          <SheetTitle className="text-white">
            {t("basic_info_title")}
          </SheetTitle>
          <SheetDescription className="text-zinc-400">
            {t("basic_info_subtitle")}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Business Name - Read Only */}
          <div className="space-y-2">
            <Label className="text-zinc-300 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-zinc-500" />
              {t("business_name")}
              <Lock className="h-3 w-3 text-zinc-600 ml-auto" />
            </Label>
            <div className="h-12 px-3 flex items-center bg-zinc-800/30 border border-zinc-800 rounded-md text-zinc-400">
              {businessName}
            </div>
            <p className="text-xs text-zinc-600">
              {t("business_name_managed")}
            </p>
          </div>

          {/* Primary Category - Editable */}
          <div className="space-y-2">
            <Label className="text-zinc-300 flex items-center gap-2">
              <Tag className="h-4 w-4 text-zinc-500" />
              {t("primary_category")}
              <TipsBubble tipKeys={fieldTipsKeys.primaryCategory} t={t} />
            </Label>
            <CategorySearch
              value={localPrimaryCategory}
              onChange={setLocalPrimaryCategory}
              regionCode={regionCode}
              languageCode="en"
            />
            <p className="text-xs text-zinc-500">
              {t("primary_category_hint")}
            </p>
          </div>

          {/* Additional Categories */}
          <div className="space-y-2">
            <Label className="text-zinc-300 flex items-center gap-2">
              <Plus className="h-4 w-4 text-zinc-500" />
              {t("additional_categories")}
              <span className="text-xs text-zinc-600 ml-auto mr-1">
                {localAdditionalCategories.length}/9
              </span>
              <TipsBubble tipKeys={fieldTipsKeys.additionalCategories} t={t} />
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
              {t("additional_categories_hint")}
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
              {t("phone_number")}
              <TipsBubble tipKeys={fieldTipsKeys.phone} t={t} />
            </Label>
            <Input
              id="phone"
              type="tel"
              placeholder={t("phone_placeholder")}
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
            <p className="text-xs text-zinc-500">{t("phone_hint")}</p>
          </div>

          {/* Website */}
          <div className="space-y-2">
            <Label
              htmlFor="website"
              className="text-zinc-300 flex items-center gap-2"
            >
              <Globe className="h-4 w-4 text-zinc-500" />
              {t("website_url")}
              <TipsBubble tipKeys={fieldTipsKeys.website} t={t} />
            </Label>
            <Input
              id="website"
              type="url"
              placeholder={t("website_placeholder")}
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
            <p className="text-xs text-zinc-500">{t("website_hint")}</p>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="description"
                className="text-zinc-300 flex items-center gap-2"
              >
                <FileText className="h-4 w-4 text-zinc-500" />
                {t("description")}
                <TipsBubble tipKeys={fieldTipsKeys.description} t={t} />
              </Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleGenerateDescription}
                isLoading={isGenerating}
                loadingText={t("generating")}
                className="h-7 text-xs text-orange-500 hover:text-orange-400 hover:bg-orange-500/10"
              >
                <Sparkles className="h-3 w-3 mr-1" />
                {t("ai_generate")}
              </Button>
            </div>
            <Textarea
              id="description"
              placeholder={t("desc_placeholder")}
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
              <p className="text-xs text-zinc-500">{t("description_hint")}</p>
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
            {t("cancel")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!hasChanges}
            isLoading={isSaving}
            loadingText={t("saving")}
            className="flex-1 bg-orange-500 text-black hover:bg-orange-400"
          >
            <Save className="mr-2 h-4 w-4" />
            {t("save_changes")}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// Keep the old export name for backward compatibility
export { BasicInfoEditSheet as ContactEditSheet };
