import { sql } from "drizzle-orm";
import { reviews } from "@/lib/db/schema";

/** SQL twin of isBulkThanksEligible (lib/reviews/star-only.ts). */
export const starOnlyUnreplied = sql`(${reviews.isReplied} is not true and coalesce(btrim(${reviews.comment}), '') = '' and ${reviews.starRating} >= 3)`;
