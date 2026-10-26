"use client";

import { useState, useEffect } from "react";
import { Phone, Globe, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionWrapper, InfoRow } from "./section-wrapper";
import { CategorySearch } from "./category-search";
import { CategorySuggestionChips } from "./category-suggestion-chips";
import type { ProfileData } from "../hooks/use-profile-data";
import { sanitizeUrl } from "@/lib/utils";
import {
  MAX_ADDITIONAL_CATEGORIES,
  type CategorySuggestion,
} from "@/lib/profile/category-suggestions";
import { useTranslations } from "next-intl";

// ============================================================================
// Types
// ============================================================================

interface BasicInfoSectionProps {
  data: ProfileData;
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>;
  isUpdating: boolean;
  /** Opens straight in edit mode (used when a place-card part is clicked). */
  startEditing?: boolean;
  disabled?: boolean;
  /** Real-data additional categories worth adding (may be empty). */
  categorySuggestions?: CategorySuggestion[];
}

interface CategoryOption {
  displayName: string;
  categoryId: string;
}

// ============================================================================
// Component
// ============================================================================

export function BasicInfoSection({
  data,
  onUpdate,
  isUpdating,
  disabled,
  startEditing = false,
  categorySuggestions = [],
}: BasicInfoSectionProps): React.JSX.Element {
  const t = useTranslations("profile");
  const tSettings = useTranslations("settings");
  const [isEditing, setIsEditing] = useState(startEditing);

  const isNonEmptyString = (value: string | null | undefined): boolean =>
    value !== null && value !== undefined && value.trim() !== "";

  const getPrimaryCategory = (profile: ProfileData): CategoryOption | null => {
    const categoryName = profile.primaryCategory ?? "";
    const categoryId = profile.primaryCategoryId ?? "";

    if (categoryName !== "" && categoryId !== "") {
      return {
        displayName: categoryName,
        categoryId,
      };
    }

    return null;
  };

  // Form state
  const [businessName, setBusinessName] = useState(data.locationName ?? "");
  const [phone, setPhone] = useState(data.phone ?? "");
  const [website, setWebsite] = useState(data.websiteUrl ?? "");
  const [primaryCategory, setPrimaryCategory] = useState<CategoryOption | null>(
    getPrimaryCategory(data),
  );
  const [additionalCategories, setAdditionalCategories] = useState<
    CategoryOption[]
  >(data.additionalCategories ?? []);

  // Reset form when data changes
  useEffect((): void => {
    setBusinessName(data.locationName ?? "");
    setPhone(data.phone ?? "");
    setWebsite(data.websiteUrl ?? "");
    setPrimaryCategory(getPrimaryCategory(data));
    setAdditionalCategories(data.additionalCategories ?? []);
  }, [data]);

  const addCategory = (cat: CategoryOption): void =>
    setAdditionalCategories((cur) =>
      cur.length >= MAX_ADDITIONAL_CATEGORIES ||
      cur.some((c) => c.categoryId === cat.categoryId)
        ? cur
        : [...cur, cat],
    );
  const pendingSuggestions =
    additionalCategories.length >= MAX_ADDITIONAL_CATEGORIES
      ? []
      : categorySuggestions.filter(
          (s) => !additionalCategories.some((c) => c.categoryId === s.name),
        );

  // Handle save
  const handleSave = async (): Promise<void> => {
    const businessNameValue = businessName.trim();
    const phoneValue = phone.trim();
    const websiteValue = website.trim();
    const primaryCategoryName = primaryCategory?.displayName ?? "";
    const primaryCategoryId = primaryCategory?.categoryId ?? "";
    const hasPrimaryCategory =
      primaryCategoryName !== "" && primaryCategoryId !== "";

    const success = await onUpdate({
      locationName:
        businessNameValue !== "" ? businessNameValue : data.locationName,
      phone: phoneValue !== "" ? phoneValue : null,
      websiteUrl: websiteValue !== "" ? websiteValue : null,
      primaryCategory: hasPrimaryCategory ? primaryCategoryName : null,
      primaryCategoryId: hasPrimaryCategory ? primaryCategoryId : null,
      additionalCategories:
        additionalCategories.length > 0 ? additionalCategories : null,
    });
    if (success) {
      setIsEditing(false);
    }
  };

  // Handle cancel
  const handleCancel = (): void => {
    setBusinessName(data.locationName ?? "");
    setPhone(data.phone ?? "");
    setWebsite(data.websiteUrl ?? "");
    setPrimaryCategory(getPrimaryCategory(data));
    setAdditionalCategories(data.additionalCategories ?? []);
    setIsEditing(false);
  };

  const safeWebsiteUrl = sanitizeUrl(data.websiteUrl);
  const primaryCategoryName = data.primaryCategory ?? "";
  const displayPrimaryCategory =
    primaryCategoryName !== "" ? primaryCategoryName : t("not_set");
  const additionalCategoryLabels =
    data.additionalCategories?.map((c) => c.displayName).join(", ") ?? "";
  const hasAdditionalCategories = additionalCategoryLabels !== "";
  const phoneValue = data.phone ?? "";
  const hasPhoneValue = phoneValue !== "";
  const hasSafeWebsiteUrl = safeWebsiteUrl !== "";

  return (
    <SectionWrapper
      isEditing={isEditing}
      disabled={disabled}
      onEdit={() => setIsEditing(true)}
      onCancel={handleCancel}
      onSave={handleSave}
      isSaving={isUpdating}
      editContent={
        <div className="space-y-4">
          {/* Business Name */}
          <div>
            <Label htmlFor="profile-business-name" className="text-xs">
              {t("business_name")}
            </Label>
            <Input
              id="profile-business-name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
            />
            {businessName.trim() !== (data.locationName ?? "").trim() && (
              <p className="text-2xs text-warning mt-1">
                {t("business_name_change_warning")}
              </p>
            )}
          </div>

          {/* Primary Category */}
          <div>
            <Label htmlFor="profile-primary-category" className="text-xs">
              {t("primary_category")}
            </Label>
            <CategorySearch
              id="profile-primary-category"
              value={primaryCategory}
              onChange={setPrimaryCategory}
              regionCode={data.address?.regionCode ?? "AE"}
            />
          </div>

          {/* Additional Categories */}
          <div>
            <Label htmlFor="profile-additional-category" className="text-xs">
              {t("additional_categories")}
            </Label>
            <CategorySearch
              id="profile-additional-category"
              value={null}
              onChange={(cat) => {
                if (cat !== null) addCategory(cat);
              }}
              suggestedCategories={pendingSuggestions}
              regionCode={data.address?.regionCode ?? "AE"}
            />
            <CategorySuggestionChips
              suggestions={pendingSuggestions}
              onAdd={(s) =>
                addCategory({ displayName: s.displayName, categoryId: s.name })
              }
            />
            {additionalCategories.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {additionalCategories.map((cat) => (
                  <Badge key={cat.categoryId} variant="outline">
                    {cat.displayName}
                    <Button
                      variant="ghost"
                      size="auto"
                      className="text-muted-foreground hover:text-foreground"
                      aria-label={tSettings("remove")}
                      onClick={() =>
                        setAdditionalCategories(
                          additionalCategories.filter(
                            (c) => c.categoryId !== cat.categoryId,
                          ),
                        )
                      }
                    >
                      ×
                    </Button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Phone */}
          <div>
            <Label htmlFor="profile-phone" className="text-xs">
              {t("phone_number")}
            </Label>
            <div className="relative">
              <Phone className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+971 4 123 4567"
                className="ps-10"
              />
            </div>
          </div>

          {/* Website */}
          <div>
            <Label htmlFor="profile-website" className="text-xs">
              {t("website")}
            </Label>
            <div className="relative">
              <Globe className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="profile-website"
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder={t("placeholder_website")}
                className="ps-10"
              />
            </div>
          </div>
        </div>
      }
    >
      {/* View Mode Content */}
      <div className="space-y-1">
        <InfoRow
          label={t("business_name")}
          value={data.locationName}
          isComplete={isNonEmptyString(data.locationName)}
        />
        <InfoRow
          label={t("category")}
          value={
            <div className="flex items-center gap-1">
              <Tag className="w-3 h-3 text-muted-foreground" />
              {displayPrimaryCategory}
            </div>
          }
          isComplete={isNonEmptyString(data.primaryCategory)}
        />
        {hasAdditionalCategories && (
          <InfoRow
            label={t("additional_categories")}
            value={additionalCategoryLabels}
            isComplete
          />
        )}
        <InfoRow
          label={t("phone")}
          value={
            hasPhoneValue ? (
              <a
                href={`tel:${phoneValue}`}
                className="text-brand hover:underline"
              >
                {phoneValue}
              </a>
            ) : null
          }
          isComplete={hasPhoneValue}
        />
        <InfoRow
          label={t("website")}
          value={
            hasSafeWebsiteUrl ? (
              <a
                href={safeWebsiteUrl ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand hover:underline"
              >
                {safeWebsiteUrl?.replace(/^https?:\/\//, "").split("/")[0]}
              </a>
            ) : null
          }
          isComplete={hasSafeWebsiteUrl}
        />
      </div>
    </SectionWrapper>
  );
}
