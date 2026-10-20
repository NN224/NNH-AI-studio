import "server-only";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import type { db } from "@/lib/db";
import { googleAccounts, locations } from "@/lib/db/schema";
import { getValidAccessToken } from "@/lib/google/api-client";
import { buildLocationPatch } from "@/lib/google/location-patch";
import type {
  ProfileChanges,
  ProfileSaveResult,
} from "@/lib/profile/profile-changes-schema";
import { logger } from "@/lib/logger";

export type Database = typeof db;

function sanitizePayloadForLog(
  payload: Record<string, unknown>,
): Record<string, unknown> {
  const sanitized = { ...payload };
  if (sanitized.phoneNumbers && typeof sanitized.phoneNumbers === "object") {
    const p = sanitized.phoneNumbers as { primaryPhone?: string };
    if (p.primaryPhone) {
      sanitized.phoneNumbers = {
        primaryPhone:
          p.primaryPhone.length > 4 ? `***${p.primaryPhone.slice(-4)}` : "***",
      };
    }
  }
  if (sanitized.profile && typeof sanitized.profile === "object") {
    const prof = sanitized.profile as { description?: string | null };
    if (prof.description && prof.description.length > 50) {
      sanitized.profile = {
        description: `${prof.description.slice(0, 50)}... [TRUNCATED]`,
      };
    }
  }
  return sanitized;
}

export async function applyProfileChanges(params: {
  db: Database;
  userId: string;
  locationId: string;
  changes: ProfileChanges;
}): Promise<ProfileSaveResult> {
  const { db, userId, locationId, changes } = params;

  // 1. Load location
  const locationRows = await db
    .select()
    .from(locations)
    .where(eq(locations.id, locationId))
    .limit(1);

  if (locationRows.length === 0) {
    return { status: "rejected", googleMessage: "Location not found." };
  }

  const loc = locationRows[0];

  // 2. Load Google Account
  const accountRows = await db
    .select()
    .from(googleAccounts)
    .where(eq(googleAccounts.id, loc.accountId))
    .limit(1);

  if (accountRows.length === 0 || accountRows[0].status !== "connected") {
    return { status: "reconnect" };
  }

  const account = accountRows[0];

  // 3. Obtain valid access token
  const accessToken = await getValidAccessToken({
    id: account.id,
    accessToken: account.accessToken,
    refreshToken: account.refreshToken,
    tokenExpiresAt: account.tokenExpiresAt,
  });

  if (!accessToken || accessToken.trim() === "") {
    return { status: "reconnect" };
  }

  // 4. Build pure patch
  const patch = buildLocationPatch(loc, changes);
  if (patch.status === "invalid") {
    return patch;
  }

  const hasMaskChanges = patch.updateMask.length > 0;
  const hasAttributeChanges =
    patch.attributes !== null && patch.attributes.attributeMask !== "";

  if (!hasMaskChanges && !hasAttributeChanges) {
    return { status: "unchanged" };
  }

  // 5. Send main location patch if updateMask is non-empty
  if (hasMaskChanges) {
    const apiUrl = `https://mybusinessbusinessinformation.googleapis.com/v1/${loc.googleLocationId}?updateMask=${patch.updateMask.join(",")}`;

    logger.info({
      action: "applyProfileChanges",
      userId,
      locationId,
      status: "patching_google",
      updateMask: patch.updateMask,
      payload: sanitizePayloadForLog(patch.payload),
    });

    const response = await fetch(apiUrl, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(patch.payload),
    });

    if (response.status === 401) {
      logger.warn({
        action: "applyProfileChanges",
        userId,
        locationId,
        status: "reconnect_required",
        httpStatus: response.status,
      });
      return { status: "reconnect" };
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = errorData.error?.details?.[0];
      const fieldViolation =
        errorDetails?.fieldViolations?.[0]?.description ?? null;
      const apiMessage = errorData.error?.message ?? null;
      const googleMessage =
        typeof fieldViolation === "string" && fieldViolation.trim() !== ""
          ? fieldViolation
          : typeof apiMessage === "string" && apiMessage.trim() !== ""
            ? apiMessage
            : `Google API error: ${response.status}`;

      logger.error({
        action: "applyProfileChanges",
        userId,
        locationId,
        status: "google_rejected",
        httpStatus: response.status,
        googleMessage,
      });

      return { status: "rejected", googleMessage };
    }
  }

  // 6. Send social attributes patch if present
  if (hasAttributeChanges && patch.attributes) {
    const attrUrl = `https://mybusinessbusinessinformation.googleapis.com/v1/${loc.googleLocationId}/attributes?attributeMask=${encodeURIComponent(patch.attributes.attributeMask)}`;

    const attrResponse = await fetch(attrUrl, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(patch.attributes.body),
    });

    if (attrResponse.status === 401) {
      logger.warn({
        action: "applyProfileChanges",
        userId,
        locationId,
        status: "reconnect_required_attributes",
        httpStatus: attrResponse.status,
      });
      return { status: "reconnect" };
    }

    if (!attrResponse.ok) {
      const errorData = await attrResponse.json().catch(() => ({}));
      const errorDetails = errorData.error?.details?.[0];
      const fieldViolation =
        errorDetails?.fieldViolations?.[0]?.description ?? null;
      const apiMessage = errorData.error?.message ?? null;
      const googleMessage =
        typeof fieldViolation === "string" && fieldViolation.trim() !== ""
          ? fieldViolation
          : typeof apiMessage === "string" && apiMessage.trim() !== ""
            ? apiMessage
            : `Google API attributes error: ${attrResponse.status}`;

      logger.error({
        action: "applyProfileChanges",
        userId,
        locationId,
        status: "google_attributes_rejected",
        httpStatus: attrResponse.status,
        googleMessage,
      });

      return { status: "rejected", googleMessage };
    }
  }

  // 7. Write to DB only after Google accepts
  const now = new Date();
  await db
    .update(locations)
    .set({
      ...patch.dbUpdate,
      updatedAt: now,
      lastSyncAt: now,
    })
    .where(eq(locations.id, locationId));

  // 8. Revalidate paths
  revalidatePath("/dashboard/locations");
  revalidatePath(`/dashboard/locations/${locationId}`);
  revalidatePath(`/dashboard/locations/${locationId}/profile`);
  revalidatePath(`/dashboard/locations/${locationId}/overview`);
  revalidatePath(`/dashboard/locations/${locationId}/audit`);

  const savedFields = [...patch.updateMask];
  if (hasAttributeChanges) {
    savedFields.push("socialProfiles");
  }

  logger.info({
    action: "applyProfileChanges",
    userId,
    locationId,
    status: "saved",
    savedFields,
  });

  return { status: "saved", savedFields };
}
