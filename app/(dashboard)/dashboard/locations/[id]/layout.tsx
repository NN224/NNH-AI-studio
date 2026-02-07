import { notFound } from "next/navigation";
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

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Fixed Header with Tabs */}
      <div className="shrink-0 z-30 bg-zinc-950">
        {/* Location Header Row */}
        <div className="px-4 sm:px-6 py-3 border-b border-white/5">
          <Suspense fallback={<LocationHeaderSkeleton />}>
            <LocationHeader location={locationInfo} />
          </Suspense>
        </div>

        {/* Tabs Row */}
        <div className="px-4 sm:px-6 py-2 border-b border-white/5">
          <TabsNavigation locationId={locationId} />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 min-h-0 overflow-hidden flex-col">
        {/* Page Content */}
        <div className="flex-1 flex flex-col min-h-0 overflow-auto">
          {children}
        </div>
        {/* Compact Footer */}
        <CompactFooter />
      </div>
    </div>
  );
}
