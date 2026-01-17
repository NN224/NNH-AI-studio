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

  // Fetch only the fields needed for metadata (fast query)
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

  // ✅ جلب البيانات مباشرة من الـ DAL (Server Component)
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
          <CardContent className="pt-8 pb-8 text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-amber-500/10 flex items-center justify-center mb-6">
              <Lock className="h-8 w-8 text-amber-500" />
            </div>

            <h1 className="text-xl font-semibold mb-2">
              {t("unauthorized_access")}
            </h1>

            <p className="text-muted-foreground mb-6 text-sm">
              {t("no_permission")}
            </p>

            <Button asChild>
              <Link href="/dashboard">
                <ArrowLeft className="mr-2 h-4 w-4" />
                {t("back_to_dashboard")}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <InsightsClient locationId={locationId} initialData={insightsData} />;
}
