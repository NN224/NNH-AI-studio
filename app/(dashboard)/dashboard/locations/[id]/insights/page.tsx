import { getLocationInsights } from "@/app/data/insights";
import { InsightsClient } from "./insights-client";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { locations, googleAccounts, profiles } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";
import { Lock, ArrowLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// ============================================================================
// Constants
// ============================================================================

/** Default number of days to fetch insights data for */
const INSIGHTS_DEFAULT_DAYS = 30 as const;

// ============================================================================
// Types
// ============================================================================

interface InsightsPageProps {
  params: Promise<{
    id: string;
  }>;
}

// ============================================================================
// Dynamic Metadata (SEO)
// ============================================================================

export async function generateMetadata({
  params,
}: InsightsPageProps): Promise<Metadata> {
  const { id: locationId } = await params;

  // SECURITY: Check authentication first before querying database
  // to prevent leaking location info to unauthorized users
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    // Not authenticated - return generic, non-identifying metadata
    return {
      title: "Insights & Rankings | NNH AI Studio",
      description: "Track business performance and rankings on Google",
    };
  }

  // Authenticated - enforce RLS chain: profiles → google_accounts → locations
  // Only return location data if user owns it through their google account
  const location = await db
    .select({
      locationName: locations.locationName,
      address: locations.address,
    })
    .from(locations)
    .innerJoin(
      googleAccounts,
      eq(locations.accountId, googleAccounts.id),
    )
    .innerJoin(
      profiles,
      eq(googleAccounts.profileId, profiles.id),
    )
    .where(
      and(
        eq(locations.id, locationId),
        eq(profiles.id, user.id),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!location) {
    return {
      title: "Insights Not Found | NNH AI Studio",
      description: "Location insights not available",
    };
  }

  // Extract city from address JSON if available
  const addressData = location.address as { locality?: string } | null;
  const city = addressData?.locality;

  return {
    title: `${location.locationName} - Insights & Rankings | NNH AI Studio`,
    description: `Track rankings and performance analytics for ${location.locationName}${city ? ` in ${city}` : ""}`,
  };
}

export default async function InsightsPage({ params }: InsightsPageProps) {
  const { id: locationId } = await params;
  const t = await getTranslations("location_layout");

  // ✅ جلب البيانات مرة واحدة من الـ DAL (Server Component)
  // DAL يتعامل مع التحقق من المصادقة والملكية داخلياً
  const insightsData = await getLocationInsights({
    locationId,
    days: INSIGHTS_DEFAULT_DAYS,
  });

  // Handle different error cases when DAL returns null
  if (!insightsData) {
    // 1. Check if user is authenticated
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      // Not authenticated → redirect to login with return URL
      redirect(`/login?redirect=/dashboard/locations/${locationId}/insights`);
    }

    // 2. Check if location exists AND user has ownership through RLS chain
    // This single query enforces: profiles → google_accounts → locations
    // Returns null if location doesn't exist OR user doesn't own it
    const ownedLocation = await db
      .select({ id: locations.id })
      .from(locations)
      .innerJoin(
        googleAccounts,
        eq(locations.accountId, googleAccounts.id),
      )
      .innerJoin(
        profiles,
        eq(googleAccounts.profileId, profiles.id),
      )
      .where(
        and(
          eq(locations.id, locationId),
          eq(profiles.id, user.id),
        ),
      )
      .limit(1)
      .then((rows) => rows[0] ?? null);

    if (!ownedLocation) {
      // Either location doesn't exist OR user doesn't have access
      // Treat both cases the same to avoid leaking existence info
      notFound();
    }

    // This should never be reached since DAL should only return null
    // when location doesn't exist or user doesn't own it
    // But keeping for safety
    return (
      <div className="flex flex-col h-full items-center justify-center p-8">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <Lock className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h1 className="text-2xl font-bold mb-2">{t("access_denied")}</h1>
            <p className="text-muted-foreground mb-6">
              {t("insights_access_denied_description")}
            </p>
            <Button asChild variant="outline">
              <Link href="/dashboard/locations">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t("back_to_locations")}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ✅ Authorized and data exists - render client component
  return <InsightsClient initialData={insightsData} locationId={locationId} />;
}
