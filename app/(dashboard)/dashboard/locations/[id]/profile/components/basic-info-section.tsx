"use client";

import { useState, useEffect } from "react";
import { Building2, Phone, Globe, Tag } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionWrapper, InfoRow } from "./section-wrapper";
import { CategorySearch } from "@/components/locations/category-search";
import type { ProfileData } from "../hooks/use-profile-data";
import { sanitizeUrl } from "@/lib/utils";
import { useTranslations } from "next-intl";

// ============================================================================
// Types
// ============================================================================

interface BasicInfoSectionProps {
  data: ProfileData;
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>;
  isUpdating: boolean;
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
}: BasicInfoSectionProps) {
  const t = useTranslations("profile");
  const [isEditing, setIsEditing] = useState(false);

  // Form state
  const [phone, setPhone] = useState(data.phone || "");
  const [website, setWebsite] = useState(data.websiteUrl || "");
  const [primaryCategory, setPrimaryCategory] = useState<CategoryOption | null>(
    data.primaryCategory && data.primaryCategoryId
      ? {
          displayName: data.primaryCategory,
          categoryId: data.primaryCategoryId,
        }
      : null,
  );
  const [additionalCategories, setAdditionalCategories] = useState<
    CategoryOption[]
  >(data.additionalCategories || []);

  // Reset form when data changes
  useEffect(() => {
    setPhone(data.phone || "");
    setWebsite(data.websiteUrl || "");
    setPrimaryCategory(
      data.primaryCategory && data.primaryCategoryId
        ? {
            displayName: data.primaryCategory,
            categoryId: data.primaryCategoryId,
          }
        : null,
    );
    setAdditionalCategories(data.additionalCategories || []);
  }, [data]);

  // Calculate completion
  const fields = [
    data.locationName,
    data.primaryCategory,
    data.phone,
    data.websiteUrl,
  ];
  const completedFields = fields.filter(Boolean).length;
  const isComplete = completedFields === fields.length;
  const percentage = Math.round((completedFields / fields.length) * 100);

  // Handle save
  const handleSave = async () => {
    const success = await onUpdate({
      phone: phone || null,
      websiteUrl: website || null,
      primaryCategory: primaryCategory?.displayName || null,
      primaryCategoryId: primaryCategory?.categoryId || null,
      additionalCategories:
        additionalCategories.length > 0 ? additionalCategories : null,
    });
    if (success) {
      setIsEditing(false);
    }
  };

  // Handle cancel
  const handleCancel = () => {
    setPhone(data.phone || "");
    setWebsite(data.websiteUrl || "");
    setPrimaryCategory(
      data.primaryCategory && data.primaryCategoryId
        ? {
            displayName: data.primaryCategory,
            categoryId: data.primaryCategoryId,
          }
        : null,
    );
    setAdditionalCategories(data.additionalCategories || []);
    setIsEditing(false);
  };

  const safeWebsiteUrl = sanitizeUrl(data.websiteUrl);

  return (
    <SectionWrapper
      title={t("basic_information")}
      subtitle={t("fields_complete", {
        completed: completedFields,
        total: fields.length,
      })}
      icon={Building2}
      isComplete={isComplete}
      percentage={percentage}
      isEditing={isEditing}
      onEdit={() => setIsEditing(true)}
      onCancel={handleCancel}
      onSave={handleSave}
      isSaving={isUpdating}
      editContent={
        <div className="space-y-4">
          {/* Business Name - Read only */}
          <div>
            <Label className="text-xs text-muted-foreground">
              {t("business_name")}
            </Label>
            <Input
              value={data.locationName}
              disabled
              className="bg-muted/50 border-white/10 text-muted-foreground"
            />
            <p className="text-[10px] text-muted-foreground mt-1">
              {t("business_name_readonly_hint")}
            </p>
          </div>

          {/* Primary Category */}
          <div>
            <Label className="text-xs text-muted-foreground">
              {t("primary_category")}
            </Label>
            <CategorySearch
              value={primaryCategory}
              onChange={setPrimaryCategory}
              regionCode={data.address?.regionCode || "AE"}
            />
          </div>

          {/* Additional Categories */}
          <div>
            <Label className="text-xs text-muted-foreground">
              {t("additional_categories")}
            </Label>
            <CategorySearch
              value={null}
              onChange={(cat) => {
                if (
                  cat &&
                  !additionalCategories.find(
                    (c) => c.categoryId === cat.categoryId,
                  )
                ) {
                  setAdditionalCategories([...additionalCategories, cat]);
                }
              }}
              regionCode={data.address?.regionCode || "AE"}
            />
            {additionalCategories.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {additionalCategories.map((cat) => (
                  <span
                    key={cat.categoryId}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-muted rounded text-xs"
                  >
                    {cat.displayName}
                    <button
                      onClick={() =>
                        setAdditionalCategories(
                          additionalCategories.filter(
                            (c) => c.categoryId !== cat.categoryId,
                          ),
                        )
                      }
                      className="text-muted-foreground hover:text-foreground"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Phone */}
          <div>
            <Label className="text-xs text-muted-foreground">
              {t("phone_number")}
            </Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={t("placeholder_phone")}
                className="pl-10 bg-zinc-900 border-white/10"
              />
            </div>
          </div>

          {/* Website */}
          <div>
            <Label className="text-xs text-muted-foreground">
              {t("website")}
            </Label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder={t("placeholder_website")}
                className="pl-10 bg-zinc-900 border-white/10"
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
          isComplete={Boolean(data.locationName)}
        />
        <InfoRow
          label={t("category")}
          value={
            <div className="flex items-center gap-1">
              <Tag className="w-3 h-3 text-muted-foreground" />
              {data.primaryCategory || t("not_set")}
            </div>
          }
          isComplete={Boolean(data.primaryCategory)}
        />
        {data.additionalCategories && data.additionalCategories.length > 0 && (
          <InfoRow
            label={t("additional_categories")}
            value={data.additionalCategories
              .map((c) => c.displayName)
              .join(", ")}
            isComplete
          />
        )}
        <InfoRow
          label={t("phone")}
          value={
            data.phone ? (
              <a
                href={`tel:${data.phone}`}
                className="text-primary hover:underline"
              >
                {data.phone}
              </a>
            ) : null
          }
          isComplete={Boolean(data.phone)}
        />
        <InfoRow
          label={t("website")}
          value={
            safeWebsiteUrl ? (
              <a
                href={safeWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {safeWebsiteUrl.replace(/^https?:\/\//, "").split("/")[0]}
              </a>
            ) : null
          }
          isComplete={Boolean(safeWebsiteUrl)}
        />
      </div>
    </SectionWrapper>
  );
}
