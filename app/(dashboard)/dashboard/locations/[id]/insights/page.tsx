import { getLocationInsights } from "@/app/data/insights";
import { InsightsClient } from "./insights-client";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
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

  // Authenticated - safe to fetch location-specific data
  const location = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    columns: { locationName: true, address: true },
  });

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

    // 2. Check if location exists
    const locationExists = await db.query.locations.findFirst({
      where: eq(locations.id, locationId),
      columns: { id: true },
    });

    if (!locationExists) {
      // Location not found → use Next.js not-found page
      notFound();
    }

    // 3. Location exists but user doesn't have access → Authorization issue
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
