"use client";

import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  ProfileScoreHero,
  ProfileImprovements,
} from "@/components/locations/profile-audit";
import { SyncPromptBanner } from "@/components/locations/sync-prompt-banner";
import { useProfileData, type ProfileData } from "./hooks/use-profile-data";
import {
  BasicInfoSection,
  HoursSection,
  LocationSection,
  DescriptionSection,
  BrandingSection,
  SocialSection,
} from "./components";
import type { ProfileImprovement } from "@/lib/profile/score-calculator";
import { useState, useCallback } from "react";
import { QuickFixDialog } from "./components/quick-fix-dialog";

// ============================================================================
// Props
// ============================================================================

interface ProfileClientProps {
  locationId: string;
  initialData: ProfileData | null;
  canOptimizeDescription: boolean;
}

// ============================================================================
// Main Component
// ============================================================================

export function ProfileClient({
  locationId,
  initialData,
  canOptimizeDescription,
}: ProfileClientProps): React.JSX.Element {
  const t = useTranslations("profile");
  const router = useRouter();

  // Pass initialData to hook — skips the first client-side fetch
  const { data, isLoading, profileScore, updateSection, isUpdating } =
    useProfileData(locationId, initialData);
  const [syncPromptOpen, setSyncPromptOpen] = useState(false);

  // Wrap updateSection to show sync prompt on success
  const handleUpdate = useCallback(
    async (updates: Parameters<typeof updateSection>[0]): Promise<boolean> => {
      const success = await updateSection(updates);
      if (success) {
        setSyncPromptOpen(true);
      }
      return success;
    },
    [updateSection],
  );

  // Quick Fix State
  const [activeImprovement, setActiveImprovement] =
    useState<ProfileImprovement | null>(null);

  // Handle improvement action - smart router
  const handleImprovementAction = useCallback(
    (improvement: ProfileImprovement): void => {
      const QUICK_FIX_FIELDS = [
        "phone",
        "websiteUrl",
        "description",
        "primaryCategory",
        "additionalCategories",
        "socialProfiles",
      ];

      if (QUICK_FIX_FIELDS.includes(improvement.field)) {
        setActiveImprovement(improvement);
        return;
      }

      const fieldToSection: Record<string, string> = {
        description: "description",
        socialProfiles: "social",
        logo: "branding",
        cover: "branding",
        primaryCategory: "basic-info",
        additionalCategories: "basic-info",
        phone: "basic-info",
        websiteUrl: "basic-info",
        serviceArea: "location",
        address: "location",
      };

      const sectionId = fieldToSection[improvement.field];
      const hasSectionId = sectionId !== undefined && sectionId !== "";

      if (hasSectionId) {
        const element = document.getElementById(sectionId);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
          element.classList.add(
            "ring-2",
            "ring-primary",
            "ring-offset-2",
            "ring-offset-background",
            "transition-all",
            "duration-500",
          );
          setTimeout(() => {
            element.classList.remove(
              "ring-2",
              "ring-primary",
              "ring-offset-2",
              "ring-offset-background",
            );
          }, 2000);
        }
      }
    },
    [],
  );

  // Loading state (only shows if no initialData was provided)
  if (isLoading) {
    return (
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="h-32 bg-card/50 rounded-2xl animate-pulse" />
        <div className="space-y-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-20 bg-card/50 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (data === null || profileScore === null) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">
            {t("loading_profile")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <SyncPromptBanner
        show={syncPromptOpen}
        onClose={() => {
          setSyncPromptOpen(false);
        }}
        locationId={locationId}
      />

      {data !== null && data !== undefined && (
        <QuickFixDialog
          improvement={activeImprovement}
          isOpen={activeImprovement !== null}
          onClose={() => {
            setActiveImprovement(null);
          }}
          locationId={locationId}
          data={data}
          onUpdate={handleUpdate}
        />
      )}

      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <ProfileScoreHero
          score={profileScore}
          locationName={data.locationName}
        />

        <ProfileImprovements
          improvements={profileScore.improvements}
          onAction={handleImprovementAction}
        />

        <div className="space-y-4">
          <div id="basic-info" className="scroll-mt-24 rounded-xl">
            <BasicInfoSection
              data={data}
              onUpdate={handleUpdate}
              isUpdating={isUpdating}
            />
          </div>

          <div id="hours" className="scroll-mt-24 rounded-xl">
            <HoursSection
              data={data}
              onUpdate={handleUpdate}
              isUpdating={isUpdating}
            />
          </div>

          <div id="location" className="scroll-mt-24 rounded-xl">
            <LocationSection
              data={data}
              onUpdate={handleUpdate}
              isUpdating={isUpdating}
            />
          </div>

          <div id="description" className="scroll-mt-24 rounded-xl">
            <DescriptionSection
              data={data}
              locationId={locationId}
              onUpdate={handleUpdate}
              isUpdating={isUpdating}
              canOptimizeDescription={canOptimizeDescription}
              onUpgradeClick={() => router.push("/pricing")}
            />
          </div>

          <div id="branding" className="scroll-mt-24 rounded-xl">
            <BrandingSection data={data} locationId={locationId} />
          </div>

          <div id="social" className="scroll-mt-24 rounded-xl">
            <SocialSection
              data={data}
              locationId={locationId}
              onUpdate={handleUpdate}
              isUpdating={isUpdating}
            />
          </div>
        </div>
      </div>
    </>
  );
}
