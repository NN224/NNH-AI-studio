"use client";

import { useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  ProfileScoreHero,
  ProfileImprovements,
} from "@/components/locations/profile-audit";
import { SyncPromptBanner } from "@/components/locations/sync-prompt-banner";
import { useProfileData } from "./hooks/use-profile-data";
import {
  BasicInfoSection,
  HoursSection,
  LocationSection,
  DescriptionSection,
  BrandingSection,
  SocialSection,
} from "./components";
import type { ProfileImprovement } from "@/lib/profile/score-calculator";
import { useState, useCallback, useEffect } from "react";
import { getSubscriptionStatus } from "@/app/actions/subscription";
import { logError } from "@/lib/logger/newrelic";

// ============================================================================
// Loading Skeleton
// ============================================================================

function ProfileSkeleton(): React.JSX.Element {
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

// ============================================================================
// Main Component
// ============================================================================

export default function ProfilePage(): React.JSX.Element {
  const t = useTranslations("profile");
  const params = useParams();
  const router = useRouter();
  const locationId = params.id as string;

  const { data, isLoading, profileScore, updateSection, isUpdating } =
    useProfileData(locationId);
  const [syncPromptOpen, setSyncPromptOpen] = useState(false);

  // AI access based on subscription plan
  const [canUseAI, setCanUseAI] = useState(false);

  // Load subscription status to check AI access
  useEffect((): void => {
    async function loadSubscriptionStatus(): Promise<void> {
      try {
        const result = await getSubscriptionStatus({});
        const hasData = result.data !== null && result.data !== undefined;
        if (result.success && hasData && result.data) {
          setCanUseAI(result.data.canUseAI);
        }
      } catch (error) {
        logError("Failed to load subscription status:", error);
        setCanUseAI(false);
      }
    }
    void loadSubscriptionStatus();
  }, []);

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

  // Handle improvement action - scroll to and highlight section
  const handleImprovementAction = useCallback(
    (improvement: ProfileImprovement): void => {
      // Map improvement fields to section IDs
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
        // TODO: Implement scroll-to functionality
      }
    },
    [],
  );

  // Loading state
  if (isLoading) {
    return <ProfileSkeleton />;
  }

  // No data state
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
      {/* Sync Prompt Banner */}
      <SyncPromptBanner
        show={syncPromptOpen}
        onClose={() => setSyncPromptOpen(false)}
        locationId={locationId}
      />

      {/* Page Content */}
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        {/* ═══════════════════════════════════════════════════════
            HERO: Profile Score Summary
        ═══════════════════════════════════════════════════════ */}
        <ProfileScoreHero
          score={profileScore}
          locationName={data.locationName}
        />

        {/* ═══════════════════════════════════════════════════════
            SUGGESTED IMPROVEMENTS
        ═══════════════════════════════════════════════════════ */}
        <ProfileImprovements
          improvements={profileScore.improvements}
          onAction={handleImprovementAction}
        />

        {/* ═══════════════════════════════════════════════════════
            PROFILE SECTIONS
        ═══════════════════════════════════════════════════════ */}
        <div className="space-y-4">
          {/* Basic Information */}
          <BasicInfoSection
            data={data}
            onUpdate={handleUpdate}
            isUpdating={isUpdating}
          />

          {/* Business Hours */}
          <HoursSection
            data={data}
            onUpdate={handleUpdate}
            isUpdating={isUpdating}
          />

          {/* Location & Service Area */}
          <LocationSection
            data={data}
            onUpdate={handleUpdate}
            isUpdating={isUpdating}
          />

          {/* Business Description */}
          <DescriptionSection
            data={data}
            locationId={locationId}
            onUpdate={handleUpdate}
            isUpdating={isUpdating}
            canUseAI={canUseAI}
            onUpgradeClick={() => router.push("/pricing")}
          />

          {/* Branding & Photos */}
          <BrandingSection data={data} locationId={locationId} />

          {/* Social Profiles */}
          <SocialSection
            data={data}
            locationId={locationId}
            onUpdate={handleUpdate}
            isUpdating={isUpdating}
          />
        </div>
      </div>
    </>
  );
}
