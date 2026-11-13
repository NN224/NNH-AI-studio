import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  googleAccounts,
  knowledgeBase,
  locations,
  notifications,
  businessDna,
  reviewPatterns,
  reviews,
} from "@/lib/db/schema";

type ToolAuthorizationParams = {
  userId: string;
  activeLocationId?: string;
  input: Record<string, unknown>;
};

type GuardedToolInput = Record<string, unknown> & {
  locationId?: string;
  reviewId?: string;
  notificationId?: string;
  patternId?: string;
  entryId?: string;
};

async function ensureLocationOwnership(
  userId: string,
  requestedLocationId: string,
): Promise<string> {
  const [ownedLocation] = await db
    .select({ id: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(
        eq(locations.id, requestedLocationId),
        eq(googleAccounts.profileId, userId),
        // No tool may act on a location that is not live on Google.
        eq(locations.isLiveOnGoogle, true),
      ),
    )
    .limit(1);

  if (ownedLocation === undefined) {
    throw new Error("Tool access denied for this location");
  }

  return ownedLocation.id;
}

async function ensureReviewOwnership(
  userId: string,
  reviewId: string,
): Promise<string> {
  const [ownedReview] = await db
    .select({ locationId: reviews.locationId })
    .from(reviews)
    .innerJoin(locations, eq(reviews.locationId, locations.id))
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(
        eq(reviews.id, reviewId),
        eq(googleAccounts.profileId, userId),
        eq(locations.isLiveOnGoogle, true),
      ),
    )
    .limit(1);

  if (ownedReview === undefined) {
    throw new Error("Tool access denied for this review");
  }

  return ownedReview.locationId;
}

async function ensureNotificationOwnership(
  userId: string,
  notificationId: string,
): Promise<string | null> {
  const [ownedNotification] = await db
    .select({
      locationId: notifications.locationId,
    })
    .from(notifications)
    .where(
      and(
        eq(notifications.id, notificationId),
        eq(notifications.profileId, userId),
      ),
    )
    .limit(1);

  if (ownedNotification === undefined) {
    throw new Error("Tool access denied for this notification");
  }

  return ownedNotification.locationId;
}

async function ensurePatternOwnership(
  userId: string,
  patternId: string,
): Promise<string> {
  const [ownedPattern] = await db
    .select({ locationId: reviewPatterns.locationId })
    .from(reviewPatterns)
    .innerJoin(locations, eq(reviewPatterns.locationId, locations.id))
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(
        eq(reviewPatterns.id, patternId),
        eq(googleAccounts.profileId, userId),
      ),
    )
    .limit(1);

  if (ownedPattern === undefined) {
    throw new Error("Tool access denied for this pattern");
  }

  return ownedPattern.locationId;
}

async function ensureKnowledgeEntryOwnership(
  userId: string,
  entryId: string,
): Promise<string> {
  const [ownedEntry] = await db
    .select({ locationId: businessDna.locationId })
    .from(knowledgeBase)
    .innerJoin(businessDna, eq(knowledgeBase.dnaId, businessDna.id))
    .innerJoin(locations, eq(businessDna.locationId, locations.id))
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(knowledgeBase.id, entryId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  if (ownedEntry === undefined) {
    throw new Error("Tool access denied for this knowledge base entry");
  }

  return ownedEntry.locationId;
}

function ensureActiveLocationMatch(
  activeLocationId: string | undefined,
  targetLocationId: string | null,
): void {
  if (
    activeLocationId !== undefined &&
    targetLocationId !== null &&
    targetLocationId !== activeLocationId
  ) {
    throw new Error("Tool access denied outside the current location");
  }
}

export async function authorizeToolInput<T extends GuardedToolInput>({
  userId,
  activeLocationId,
  input,
}: ToolAuthorizationParams & {
  input: T;
}): Promise<T> {
  const authorizedInput: GuardedToolInput = { ...input };

  if (typeof authorizedInput.locationId === "string") {
    const locationId = await ensureLocationOwnership(
      userId,
      authorizedInput.locationId,
    );
    ensureActiveLocationMatch(activeLocationId, locationId);
    authorizedInput.locationId = locationId;
  }

  if (typeof authorizedInput.reviewId === "string") {
    const reviewLocationId = await ensureReviewOwnership(
      userId,
      authorizedInput.reviewId,
    );
    ensureActiveLocationMatch(activeLocationId, reviewLocationId);

    if (
      typeof authorizedInput.locationId === "string" &&
      authorizedInput.locationId !== reviewLocationId
    ) {
      throw new Error("Tool input does not match the review location");
    }
  }

  if (typeof authorizedInput.notificationId === "string") {
    const notificationLocationId = await ensureNotificationOwnership(
      userId,
      authorizedInput.notificationId,
    );
    ensureActiveLocationMatch(activeLocationId, notificationLocationId);

    if (
      typeof authorizedInput.locationId === "string" &&
      notificationLocationId !== null &&
      authorizedInput.locationId !== notificationLocationId
    ) {
      throw new Error("Tool input does not match the notification location");
    }
  }

  if (typeof authorizedInput.patternId === "string") {
    const patternLocationId = await ensurePatternOwnership(
      userId,
      authorizedInput.patternId,
    );
    ensureActiveLocationMatch(activeLocationId, patternLocationId);

    if (
      typeof authorizedInput.locationId === "string" &&
      authorizedInput.locationId !== patternLocationId
    ) {
      throw new Error("Tool input does not match the pattern location");
    }
  }

  if (typeof authorizedInput.entryId === "string") {
    const entryLocationId = await ensureKnowledgeEntryOwnership(
      userId,
      authorizedInput.entryId,
    );
    ensureActiveLocationMatch(activeLocationId, entryLocationId);

    if (
      typeof authorizedInput.locationId === "string" &&
      authorizedInput.locationId !== entryLocationId
    ) {
      throw new Error(
        "Tool input does not match the knowledge base entry location",
      );
    }
  }

  return authorizedInput as T;
}
