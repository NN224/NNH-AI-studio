import {
  getReviewsAction,
  getLocationsForSyncAction,
} from "@/app/actions/reviews";
import { ReviewsClient } from "./reviews-client";

export default async function ReviewsPage() {
  const [reviewsData, locationsData] = await Promise.all([
    getReviewsAction(),
    getLocationsForSyncAction(),
  ]);

  return (
    <ReviewsClient
      initialReviews={reviewsData.reviews}
      locations={locationsData.locations}
      hasGoogleAccount={reviewsData.hasGoogleAccount ?? true}
      hasLocations={reviewsData.hasLocations ?? true}
      error={reviewsData.error}
    />
  );
}
