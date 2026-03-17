"use client";

import { useState, useEffect, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Wand2, CheckCircle2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { CategorySearch } from "@/components/locations/category-search";
import type { ProfileImprovement } from "@/lib/profile/score-calculator";
import type { ProfileData } from "../hooks/use-profile-data";
import { generateDescription } from "@/app/actions/ai-description";
import { suggestRelatedCategoriesAction } from "@/app/actions/search";
import { logError } from "@/lib/logger";
import {
  SocialProfilesEditor,
  type SocialProfiles,
} from "@/components/locations/social-profiles-editor";

// ============================================================================
// Types
// ============================================================================

interface QuickFixDialogProps {
  improvement: ProfileImprovement | null;
  isOpen: boolean;
  onClose: () => void;
  locationId: string;
  data: ProfileData;
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>;
}

// ============================================================================
// Component
// ============================================================================

export function QuickFixDialog({
  improvement,
  isOpen,
  onClose,
  locationId,
  data,
  onUpdate,
}: QuickFixDialogProps): React.JSX.Element | null {
  const t = useTranslations("profile");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Form States
  const [textValue, setTextValue] = useState("");
  const [categoryValue, setCategoryValue] = useState<{
    displayName: string;
    categoryId: string;
  } | null>(null);
  const [additionalCategoriesValue, setAdditionalCategoriesValue] = useState<
    { displayName: string; categoryId: string }[]
  >([]);
  const [suggestedCategories, setSuggestedCategories] = useState<
    { name: string; displayName: string }[]
  >([]);
  const [socialProfilesValue, setSocialProfilesValue] =
    useState<SocialProfiles>({});

  // Initialize state based on improvement type
  useEffect(() => {
    if (improvement === null || improvement === undefined) return;

    switch (improvement.field) {
      case "phone":
        setTextValue((data.phone ?? "") !== "" ? (data.phone ?? "") : "");
        break;
      case "websiteUrl":
        setTextValue(
          (data.websiteUrl ?? "") !== "" ? (data.websiteUrl ?? "") : "",
        );
        break;
      case "description":
        setTextValue(
          (data.description ?? "") !== "" ? (data.description ?? "") : "",
        );
        break;
      case "primaryCategory":
        if (
          (data.primaryCategory ?? "") !== "" &&
          (data.primaryCategoryId ?? "") !== ""
        ) {
          setCategoryValue({
            displayName: data.primaryCategory ?? "",
            categoryId: data.primaryCategoryId ?? "",
          });
        } else {
          setCategoryValue(null);
        }
        break;
      case "additionalCategories":
        setAdditionalCategoriesValue(
          Array.isArray(data.additionalCategories)
            ? data.additionalCategories
            : [],
        );
        break;
      case "socialProfiles":
        setSocialProfilesValue(
          data.socialProfiles !== null &&
            data.socialProfiles !== undefined &&
            typeof data.socialProfiles === "object"
            ? data.socialProfiles
            : {},
        );
        break;
      default:
        setTextValue("");
        setCategoryValue(null);
        setAdditionalCategoriesValue([]);
        setSocialProfilesValue({});
    }
  }, [improvement, data]);

  // Fetch suggested categories when editing additional categories
  useEffect(() => {
    const fetchSuggestions = async (): Promise<void> => {
      if (
        improvement?.field === "additionalCategories" &&
        (data.primaryCategoryId ?? "") !== ""
      ) {
        try {
          const result = await suggestRelatedCategoriesAction({
            primaryCategoryId: data.primaryCategoryId ?? "",
            primaryCategoryDisplayName:
              (data.primaryCategory ?? "") !== ""
                ? (data.primaryCategory ?? "")
                : "",
            regionCode:
              (data.address?.regionCode ?? "") !== ""
                ? (data.address?.regionCode ?? "")
                : "AE",
            languageCode:
              (data.address?.languageCode ?? "") !== ""
                ? (data.address?.languageCode ?? "")
                : "en",
            excludeCategoryIds: additionalCategoriesValue.map(
              (c) => c.categoryId,
            ),
          });

          if (
            result.success === true &&
            result.data !== null &&
            result.data !== undefined
          ) {
            setSuggestedCategories(
              Array.isArray(result.data.categories)
                ? result.data.categories
                : [],
            );
          }
        } catch (error) {
          logError("Failed to fetch suggested categories", error);
        }
      } else {
        setSuggestedCategories([]);
      }
    };

    void fetchSuggestions();
  }, [
    improvement?.field,
    data.primaryCategoryId,
    data.primaryCategory,
    data.address?.regionCode,
    data.address?.languageCode,
    additionalCategoriesValue,
  ]);

  if (improvement === null || improvement === undefined) return null;

  const handleSave = async (): Promise<void> => {
    setIsSubmitting(true);
    try {
      let success = false;
      const updates: Partial<ProfileData> = {};

      switch (improvement.field) {
        case "phone":
          updates.phone = textValue;
          break;
        case "websiteUrl":
          updates.websiteUrl = textValue;
          break;
        case "description":
          updates.description = textValue;
          break;
        case "primaryCategory":
          if (categoryValue !== null && categoryValue !== undefined) {
            updates.primaryCategory = categoryValue.displayName;
            updates.primaryCategoryId = categoryValue.categoryId;
          }
          break;
        case "additionalCategories":
          updates.additionalCategories = additionalCategoriesValue;
          break;
        case "socialProfiles":
          updates.socialProfiles = socialProfilesValue;
          break;
        // Add more cases as needed
      }

      if (Object.keys(updates).length > 0) {
        success = await onUpdate(updates);
      }

      if (success) {
        toast.success(t("changes_saved"));
        onClose();
      } else {
        toast.error(t("failed_to_save"));
      }
    } catch (error) {
      logError("Quick Fix Save Error", error);
      toast.error(t("error_occurred"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGenerateDescription = async (
    tone: "professional" | "friendly" | "luxury",
  ): Promise<void> => {
    setIsGenerating(true);
    try {
      const result = await generateDescription({ locationId, tone });
      if (
        result.success === true &&
        result.data !== null &&
        result.data !== undefined &&
        (result.data.description ?? "") !== ""
      ) {
        setTextValue(result.data.description);
        toast.success(t("description_generated"));
      } else {
        toast.error(
          (result.error ?? "") !== ""
            ? (result.error ?? "")
            : t("failed_to_generate"),
        );
      }
    } catch {
      toast.error(t("failed_to_generate"));
    } finally {
      setIsGenerating(false);
    }
  };

  // Render content based on improvement type
  const renderContent = (): ReactNode => {
    switch (improvement.field) {
      case "phone":
        return (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="phone">{t("phone_number")}</Label>
              <Input
                id="phone"
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="+1 234 567 8900"
              />
              <p className="text-xs text-muted-foreground">
                {t("phone_help_text")}
              </p>
            </div>
          </div>
        );

      case "websiteUrl":
        return (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="website">{t("website")}</Label>
              <Input
                id="website"
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="https://example.com"
              />
            </div>
          </div>
        );

      case "primaryCategory":
        return (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{t("primary_category")}</Label>
              <CategorySearch
                value={categoryValue}
                onChange={setCategoryValue}
                regionCode={
                  (data.address?.regionCode ?? "").trim() !== ""
                    ? (data.address?.regionCode as string)
                    : "AE"
                }
              />
              <p className="text-xs text-muted-foreground">
                {t("category_help_text")}
              </p>
            </div>
          </div>
        );

      case "additionalCategories":
        return (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>{t("additional_categories")}</Label>
              <CategorySearch
                value={null}
                onChange={(cat) => {
                  if (
                    cat &&
                    !additionalCategoriesValue.find(
                      (c) => c.categoryId === cat.categoryId,
                    )
                  ) {
                    setAdditionalCategoriesValue([
                      ...additionalCategoriesValue,
                      cat,
                    ]);
                  }
                }}
                regionCode={
                  (data.address?.regionCode ?? "").trim() !== ""
                    ? (data.address?.regionCode as string)
                    : "AE"
                }
                suggestedCategories={suggestedCategories}
              />
              <p className="text-xs text-muted-foreground">
                {t("add_cat_help")}
              </p>

              {additionalCategoriesValue.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {additionalCategoriesValue.map((cat) => (
                    <div
                      key={cat.categoryId}
                      className="flex items-center gap-1 bg-secondary text-secondary-foreground px-2 py-1 rounded-md text-xs"
                    >
                      <span>{cat.displayName}</span>
                      <button
                        onClick={() =>
                          setAdditionalCategoriesValue(
                            additionalCategoriesValue.filter(
                              (c) => c.categoryId !== cat.categoryId,
                            ),
                          )
                        }
                        className="hover:text-destructive transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );

      case "socialProfiles":
        return (
          <div className="space-y-4 py-4">
            <SocialProfilesEditor
              value={socialProfilesValue}
              onChange={setSocialProfilesValue}
              locationId={locationId}
            />
          </div>
        );

      case "description":
        return (
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-3 gap-2 mb-4">
              <Button
                variant="outline"
                size="sm"
                disabled={isGenerating}
                onClick={() => void handleGenerateDescription("professional")}
                className="text-xs"
              >
                <Wand2 className="w-3 h-3 mr-1" />
                Professional
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isGenerating}
                onClick={() => void handleGenerateDescription("friendly")}
                className="text-xs"
              >
                <Wand2 className="w-3 h-3 mr-1" />
                Friendly
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isGenerating}
                onClick={() => void handleGenerateDescription("luxury")}
                className="text-xs"
              >
                <Wand2 className="w-3 h-3 mr-1" />
                Luxury
              </Button>
            </div>

            <div className="relative">
              <Textarea
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder={t("description_placeholder")}
                rows={6}
                className="resize-none"
              />
              {isGenerating && (
                <div className="absolute inset-0 bg-background/50 flex items-center justify-center backdrop-blur-sm rounded-md">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              )}
            </div>
          </div>
        );

      default:
        return (
          <div className="py-4 text-center">
            <p className="text-muted-foreground">{t("use_section_editor")}</p>
          </div>
        );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(_open) => !isSubmitting && onClose()}>
      <DialogContent className="sm:max-w-lg overflow-hidden">
        <DialogHeader>
          <DialogTitle>{improvement.title}</DialogTitle>
          <DialogDescription>{improvement.description}</DialogDescription>
        </DialogHeader>

        {renderContent()}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            {t("cancel")}
          </Button>
          {improvement.field !== "unknown" && (
            <Button
              onClick={() => void handleSave()}
              disabled={isSubmitting || isGenerating}
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <CheckCircle2 className="w-4 h-4 mr-2" />
              )}
              {t("save_changes")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
