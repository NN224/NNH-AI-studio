import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { getTranslations } from "next-intl/server";
import { PauseCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getLocation } from "@/app/data/locations";
import {
  TabsNavigation,
  LocationHeader,
  LocationHeaderSkeleton,
  CompactFooter,
  type LocationBasicInfo,
} from "./_components";
import { Suspense } from "react";

// ============================================================================
// Types
// ============================================================================

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{
    id: string;
  }>;
}

// UUID validation
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(id: string): boolean {
  return typeof id === "string" && UUID_REGEX.test(id);
}

// ============================================================================
// Server Component - Layout
// ============================================================================

export default async function LocationDetailLayout({
  children,
  params,
}: LayoutProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;

  // Early validation
  if (!isValidUUID(locationId)) {
    notFound();
  }

  // Fetch location data (cached - shared with page.tsx)
  const location = await getLocation(locationId);

  if (!location) {
    notFound();
  }

  // Transform to LocationBasicInfo for header
  const locationInfo: LocationBasicInfo = {
    id: location.id,
    locationName: location.locationName,
    primaryCategory: location.primaryCategory,
    averageRating: location.averageRating,
    totalReviewCount: location.totalReviewCount,
    address: location.address as LocationBasicInfo["address"],
    metadata: location.metadata as LocationBasicInfo["metadata"],
    logoUrl: location.logoUrl,
  };

  const isPaused = location.pausedAt !== null;
  const tPaused = isPaused ? await getTranslations("location_paused") : null;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Fixed Header with Tabs */}
      <div className="shrink-0 z-30 bg-ui-1">
        {/* Location Header Row */}
        <div className="px-4 sm:px-6 py-3 border-b border-ui-12/5">
          <Suspense fallback={<LocationHeaderSkeleton />}>
            <LocationHeader location={locationInfo} />
          </Suspense>
        </div>

        {/* Tabs Row */}
        <div className="px-4 sm:px-6 py-2 border-b border-ui-12/5">
          <TabsNavigation locationId={locationId} />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 min-h-0 overflow-hidden flex-col">
        {/* Page Content */}
        <div className="flex-1 flex flex-col min-h-0 overflow-auto">
          {isPaused && tPaused ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <Card
                size="compact"
                className="flex flex-col items-center justify-center p-8 sm:p-12 text-center border-ui-12/10 max-w-lg w-full"
              >
                <div className="p-4 rounded-full bg-warning-bg/10 border border-warning-border/20 mb-4 text-warning">
                  <PauseCircle className="h-10 w-10 text-warning" />
                </div>
                <h3 className="text-xl font-semibold text-ui-12 mb-2">
                  {tPaused("title")}
                </h3>
                <p className="text-sm text-ui-7 max-w-md mb-6 leading-relaxed">
                  {tPaused("body")}
                </p>
                <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                  <Button
                    className="w-full sm:w-auto bg-warning-bg hover:bg-warning-bg/90 text-black font-semibold"
                    asChild
                  >
                    <Link href="/pricing">{tPaused("resume_cta")}</Link>
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full sm:w-auto text-ui-7 hover:text-ui-12"
                    asChild
                  >
                    <Link href="/dashboard/locations">{tPaused("back")}</Link>
                  </Button>
                </div>
              </Card>
            </div>
          ) : (
            children
          )}
        </div>
        {/* Compact Footer */}
        <CompactFooter />
      </div>
    </div>
  );
}
