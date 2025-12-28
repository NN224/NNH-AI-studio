// app/(dashboard)/dashboard/locations/[id]/rank-tracker/page.tsx
import { redirect } from "next/navigation";

interface RankTrackerPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Location-specific Rank Tracker Page
 * Redirects to the main SEO Rankings page with location filter
 */
export default async function RankTrackerPage({ params }: RankTrackerPageProps) {
  const { id: locationId } = await params;
  
  // Redirect to main SEO Rankings page with location filter
  redirect(`/dashboard/rank-tracker?location=${locationId}`);
}
