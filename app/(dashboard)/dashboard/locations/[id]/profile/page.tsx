"use client";

import { useParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { ContextProvider } from "@/components/agent/context-provider";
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
import type { LocationsContextData } from "@/lib/store/agent-store";
import type { ProfileImprovement } from "@/lib/profile/score-calculator";
import { useState, useCallback, useEffect } from "react";
import { getSubscriptionStatus } from "@/app/actions/subscription";

// ============================================================================
// Loading Skeleton
// ============================================================================

function ProfileSkeleton() {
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

export default function ProfilePage() {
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
  useEffect(() => {
    async function loadSubscriptionStatus() {
      try {
        const result = await getSubscriptionStatus({});
        if (result.success && result.data) {
          setCanUseAI(result.data.canUseAI);
        }
      } catch (error) {
        console.error("Failed to load subscription status:", error);
        setCanUseAI(false);
      }
    }
    loadSubscriptionStatus();
  }, []);

  // Wrap updateSection to show sync prompt on success
  const handleUpdate = useCallback(
    async (updates: Parameters<typeof updateSection>[0]) => {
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
    (improvement: ProfileImprovement) => {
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
      if (sectionId) {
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
  if (!data || !profileScore) {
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

  // Prepare context data for AI sidebar
  const contextData: LocationsContextData = {
    locations: [
      {
        id: data.id,
        locationName: data.locationName,
        averageRating: null,
        totalReviewCount: null,
      },
    ],
    selectedLocationId: data.id,
  };

  return (
    <ContextProvider
      context={{
        pageType: "locations",
        data: contextData,
        suggestedActions: [
          t("action_optimize_description"),
          t("action_check_nap"),
          t("action_suggest_attributes"),
        ],
      }}
    >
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
    </ContextProvider>
  );
}
