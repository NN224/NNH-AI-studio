import type React from "react";
import { goToPublicPage } from "@/lib/i18n/navigate";
import type { CategorySuggestion } from "@/lib/profile/category-suggestions";
import { VENUE_SOCIALS } from "@/lib/profile/completeness";
import type { ProfileData } from "../../hooks/use-profile-data";
import {
  BasicInfoSection,
  BrandingSection,
  DescriptionSection,
  HoursSection,
  LocationSection,
  SocialSection,
} from "..";
import type { SectionKey } from "./sections";

interface RenderSectionContext {
  data: ProfileData;
  locationId: string;
  onUpdate: (updates: Partial<ProfileData>) => Promise<boolean>;
  isUpdating: boolean;
  isGoogleExpired: boolean;
  startEditing: boolean;
  /** The gap whose button opened the editor, if any. */
  gap: string | null;
  canOptimizeDescription: boolean;
  categorySuggestions: CategorySuggestion[];
  attributesEditor: React.ReactNode;
  photosEditor: React.ReactNode;
}

/** The existing editor for one section of the Profile tab. */
export function renderProfileSection(
  key: SectionKey,
  ctx: RenderSectionContext,
): React.ReactNode {
  const { data, locationId } = ctx;
  const common = {
    data,
    onUpdate: ctx.onUpdate,
    isUpdating: ctx.isUpdating,
    disabled: ctx.isGoogleExpired,
    startEditing: ctx.startEditing,
  };
  switch (key) {
    case "basic-info":
      return (
        <BasicInfoSection
          {...common}
          categorySuggestions={ctx.categorySuggestions}
        />
      );
    case "hours":
      return <HoursSection {...common} />;
    case "description":
      return (
        <DescriptionSection
          {...common}
          locationId={locationId}
          canOptimizeDescription={ctx.canOptimizeDescription}
          onUpgradeClick={() => goToPublicPage("/pricing")}
        />
      );
    case "location":
      return <LocationSection {...common} />;
    case "branding":
      return (
        <BrandingSection
          data={data}
          locationId={locationId}
          disabled={ctx.isGoogleExpired}
        />
      );
    case "social":
      return (
        <SocialSection
          {...common}
          locationId={locationId}
          startPlatform={
            ctx.gap === "social"
              ? VENUE_SOCIALS.find(
                  (k) => (data.socialProfiles?.[k] ?? "") === "",
                )
              : undefined
          }
        />
      );
    case "attributes":
      return ctx.attributesEditor;
    case "photos":
      return ctx.photosEditor;
  }
}
