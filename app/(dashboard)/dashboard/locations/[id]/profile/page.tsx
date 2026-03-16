import { notFound } from "next/navigation";
import { Metadata } from "next";
import { Suspense } from "react";
import { getLocation } from "@/app/data/locations";
import { normalizeServiceArea } from "@/lib/profile/service-area";
import { createClient } from "@/lib/supabase/server";
import { ProfileClient } from "./profile-client";
import type { ProfileData } from "./hooks/use-profile-data";
import type { SocialProfiles } from "@/components/locations/social-profiles-editor";
import ProfileLoading from "./loading";

// ============================================================================
// Types
// ============================================================================

interface ProfilePageProps {
  params: Promise<{
    id: string;
  }>;
}

// ============================================================================
// Metadata
// ============================================================================

export const metadata: Metadata = {
  title: "Profile | NNH AI Studio",
  description: "Manage your Google Business Profile",
};

// ============================================================================
// Server Data Fetcher (wrapped in Suspense for streaming)
// ============================================================================

async function ProfileDataFetcher({
  locationId,
}: {
  locationId: string;
}): Promise<React.JSX.Element> {
  // Fetch location + subscription status IN PARALLEL
  const [location, subscriptionData] = await Promise.all([
    getLocation(locationId),
    // Check AI access via subscription tier
    (async (): Promise<{ canUseAI: boolean }> => {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return { canUseAI: false };
      const { data } = await supabase
        .from("profiles")
        .select("subscription_tier")
        .eq("id", user.id)
        .single();
      const tier = data?.subscription_tier ?? "free";
      return { canUseAI: tier !== "free" };
    })(),
  ]);

  if (!location) {
    notFound();
  }

  // Map LocationDetail → ProfileData (same mapping as the hook did client-side)
  const profileData: ProfileData = {
    id: location.id,
    locationName: location.locationName,
    primaryCategory: location.primaryCategory,
    primaryCategoryId: location.primaryCategoryId,
    additionalCategories:
      location.additionalCategories as ProfileData["additionalCategories"],
    address: location.address as ProfileData["address"],
    latitude: location.latitude,
    longitude: location.longitude,
    serviceArea: normalizeServiceArea(location.serviceArea),
    phone: location.phone,
    websiteUrl: location.websiteUrl,
    description: location.description,
    socialProfiles: location.socialProfiles as SocialProfiles | null,
    regularHours: location.regularHours as ProfileData["regularHours"],
    specialHours: location.specialHours as ProfileData["specialHours"],
    metadata: location.metadata as ProfileData["metadata"],
  };

  return (
    <ProfileClient
      locationId={locationId}
      initialData={profileData}
      canUseAI={subscriptionData.canUseAI}
    />
  );
}

// ============================================================================
// Page Component
// ============================================================================

export default async function ProfilePage({
  params,
}: ProfilePageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;

  return (
    <Suspense fallback={<ProfileLoading />}>
      <ProfileDataFetcher locationId={locationId} />
    </Suspense>
  );
}
