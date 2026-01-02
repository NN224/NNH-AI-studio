import { ReviewsClient } from "./reviews-client";

interface ReviewsPageProps {
  searchParams: Promise<{
    locationId?: string;
  }>;
}

export default async function ReviewsPage({ searchParams }: ReviewsPageProps) {
  const params = await searchParams;

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <ReviewsClient initialLocationId={params.locationId} />
    </div>
  );
}
