/**
 * Google Business Profile Posts API Client
 *
 * API Documentation: https://developers.google.com/my-business/reference/rest/v4/accounts.locations.localPosts
 *
 * Endpoints:
 * List:   GET  /v4/accounts/ACCOUNT_ID/locations/LOCATION_ID/localPosts
 * Create: POST /v4/accounts/ACCOUNT_ID/locations/LOCATION_ID/localPosts
 * Get:    GET  /v4/accounts/ACCOUNT_ID/locations/LOCATION_ID/localPosts/POST_ID
 * Delete: DELETE /v4/accounts/ACCOUNT_ID/locations/LOCATION_ID/localPosts/POST_ID
 * Patch:  PATCH /v4/accounts/ACCOUNT_ID/locations/LOCATION_ID/localPosts/POST_ID
 *
 * All API functions throw GoogleApiError on failure for Inngest retry integration.
 */

import {
  safeGoogleFetch,
  GoogleApiError,
  isGoogleApiError,
} from "./api-client";

export { GoogleApiError, isGoogleApiError };

// ============================================================================
// Types
// ============================================================================

export interface CallToAction {
  actionType:
    | "ACTION_TYPE_UNSPECIFIED"
    | "BOOK"
    | "ORDER"
    | "SHOP"
    | "LEARN_MORE"
    | "SIGN_UP"
    | "CALL";
  url?: string;
}

export interface LocalPostEvent {
  title: string;
  schedule: {
    startDate: GoogleDate;
    startTime?: GoogleTime;
    endDate?: GoogleDate;
    endTime?: GoogleTime;
  };
}

export interface LocalPostOffer {
  couponCode?: string;
  redeemOnlineUrl?: string;
  termsConditions?: string;
}

export interface GoogleDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export interface GoogleTime {
  hours: number; // 0-23
  minutes: number; // 0-59
  seconds?: number;
  nanos?: number;
}

export interface MediaItem {
  mediaFormat: "MEDIA_FORMAT_UNSPECIFIED" | "PHOTO" | "VIDEO";
  sourceUrl?: string; // Used in requests - must be publicly accessible
  googleUrl?: string; // Used in responses - Google's hosted URL
}

export interface LocalPostRequest {
  languageCode?: string; // Default: "en"
  summary: string; // Max 1500 chars, 750 for events
  topicType?:
    | "LOCAL_POST_TOPIC_TYPE_UNSPECIFIED"
    | "STANDARD"
    | "EVENT"
    | "OFFER"
    | "ALERT";
  callToAction?: CallToAction;
  event?: LocalPostEvent;
  offer?: LocalPostOffer;
  media?: MediaItem[];
}

export interface LocalPost {
  name: string; // accounts/{accountId}/locations/{locationId}/localPosts/{postId}
  languageCode: string;
  summary: string;
  callToAction?: CallToAction;
  createTime: string;
  updateTime: string;
  event?: LocalPostEvent;
  state: "LOCAL_POST_STATE_UNSPECIFIED" | "REJECTED" | "LIVE" | "PROCESSING";
  media?: MediaItem[];
  searchUrl?: string;
  topicType: string;
  alertType?: string;
  offer?: LocalPostOffer;
}

export interface ListPostsResponse {
  localPosts?: LocalPost[];
  nextPageToken?: string;
}

// ============================================================================
// Helper Functions
// ============================================================================

const BASE_URL = "https://mybusiness.googleapis.com/v4";

/**
 * Parse date string (YYYY-MM-DD) to Google date object
 */
export function toGoogleDate(dateStr: string): GoogleDate {
  const date = new Date(dateStr);
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1, // Google uses 1-indexed months
    day: date.getDate(),
  };
}

/**
 * Parse time string (HH:MM) to Google time object
 */
export function toGoogleTime(timeStr: string): GoogleTime {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return { hours, minutes };
}

/**
 * Build a valid parent resource name for the Posts API
 * Input: "accounts/123/locations/456" or just location data
 * Output: "accounts/123/locations/456"
 */
export function buildParentResourceName(
  googleLocationId: string,
  googleAccountId?: string,
): string {
  // If already in full format, return as is
  if (googleLocationId.startsWith("accounts/")) {
    return googleLocationId;
  }

  // If location-only format: "locations/456"
  if (googleLocationId.startsWith("locations/")) {
    if (
      googleAccountId === null ||
      googleAccountId === undefined ||
      (googleAccountId ?? "") === ""
    ) {
      throw new Error(
        "googleAccountId required when googleLocationId is in 'locations/xxx' format",
      );
    }
    const locationId = googleLocationId.replace("locations/", "");
    const accountId = googleAccountId.replace("accounts/", "");
    return `accounts/${accountId}/locations/${locationId}`;
  }

  // If just the ID
  if (
    googleAccountId === null ||
    googleAccountId === undefined ||
    (googleAccountId ?? "") === ""
  ) {
    throw new Error(
      "googleAccountId required when googleLocationId is just an ID",
    );
  }
  const accountId = googleAccountId.replace("accounts/", "");
  return `accounts/${accountId}/locations/${googleLocationId}`;
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * List all local posts for a location
 * @throws GoogleApiError on failure
 */
export async function listPosts(
  parentResourceName: string,
  accessToken: string,
  options?: { pageSize?: number; pageToken?: string },
): Promise<ListPostsResponse> {
  const url = new URL(`${BASE_URL}/${parentResourceName}/localPosts`);

  if (
    options?.pageSize !== null &&
    options?.pageSize !== undefined &&
    !Number.isNaN(options.pageSize)
  ) {
    url.searchParams.append("pageSize", options.pageSize.toString());
  }
  if (
    options?.pageToken !== null &&
    options?.pageToken !== undefined &&
    (options.pageToken ?? "") !== ""
  ) {
    url.searchParams.append("pageToken", options.pageToken);
  }

  return safeGoogleFetch<ListPostsResponse>(url.toString(), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });
}

/**
 * Create a new local post
 * @throws GoogleApiError on failure
 */
export async function createPost(
  parentResourceName: string,
  accessToken: string,
  postData: LocalPostRequest,
): Promise<LocalPost> {
  const url = `${BASE_URL}/${parentResourceName}/localPosts`;

  // Build request body
  const body: LocalPostRequest = {
    languageCode:
      (postData.languageCode ?? "") !== ""
        ? (postData.languageCode ?? "")
        : "en",
    summary: postData.summary,
    topicType:
      (postData.topicType ?? "") !== "" &&
      [
        "STANDARD",
        "EVENT",
        "OFFER",
        "ALERT",
        "LOCAL_POST_TOPIC_TYPE_UNSPECIFIED",
      ].includes(postData.topicType ?? "")
        ? (postData.topicType as
            | "STANDARD"
            | "EVENT"
            | "OFFER"
            | "ALERT"
            | "LOCAL_POST_TOPIC_TYPE_UNSPECIFIED")
        : "STANDARD",
  };

  if (postData.callToAction) {
    body.callToAction = postData.callToAction;
  }

  if (postData.event && postData.topicType === "EVENT") {
    body.event = postData.event;
  }

  if (postData.offer && postData.topicType === "OFFER") {
    body.offer = postData.offer;
  }

  if (postData.media && postData.media.length > 0) {
    body.media = postData.media;
  }

  return safeGoogleFetch<LocalPost>(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

/**
 * Get a specific local post
 * @throws GoogleApiError on failure
 */
export async function getPost(
  postResourceName: string,
  accessToken: string,
): Promise<LocalPost> {
  const url = `${BASE_URL}/${postResourceName}`;

  return safeGoogleFetch<LocalPost>(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });
}

/**
 * Delete a local post
 * @throws GoogleApiError on failure (except 404 which is treated as success)
 */
export async function deletePost(
  postResourceName: string,
  accessToken: string,
): Promise<void> {
  const url = `${BASE_URL}/${postResourceName}`;

  try {
    await safeGoogleFetch<Record<string, never>>(url, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
  } catch (error) {
    // 404 is acceptable - post might already be deleted
    if (isGoogleApiError(error) && error.code === "NOT_FOUND") {
      return;
    }
    throw error;
  }
}

/**
 * Update/patch a local post
 * @throws GoogleApiError on failure
 */
export async function updatePost(
  postResourceName: string,
  accessToken: string,
  updates: Partial<LocalPostRequest>,
  updateMask: string[],
): Promise<LocalPost> {
  const url = new URL(`${BASE_URL}/${postResourceName}`);
  url.searchParams.append("updateMask", updateMask.join(","));

  return safeGoogleFetch<LocalPost>(url.toString(), {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(updates),
  });
}

/**
 * Convert our database post format to Google API format
 */
export function convertToGooglePostRequest(post: {
  summary: string;
  topicType: string;
  callToAction?: { actionType: string; url?: string } | null;
  event?: {
    title: string;
    schedule: {
      startDate: string;
      startTime?: string;
      endDate?: string;
      endTime?: string;
    };
  } | null;
  offer?: {
    couponCode?: string;
    redeemOnlineUrl?: string;
    termsConditions?: string;
  } | null;
  mediaItems?: { googleUrl: string; mediaFormat: string }[] | null;
}): LocalPostRequest {
  const request: LocalPostRequest = {
    languageCode: "en",
    summary: post.summary,
    topicType: post.topicType as LocalPostRequest["topicType"],
  };

  // Add CTA
  if (post.callToAction) {
    request.callToAction = {
      actionType: post.callToAction.actionType as CallToAction["actionType"],
      url: post.callToAction.url,
    };
  }

  // Add Event details
  if (post.event && post.topicType === "EVENT") {
    request.event = {
      title: post.event.title,
      schedule: {
        startDate: toGoogleDate(post.event.schedule.startDate),
        ...(post.event.schedule.startTime !== null &&
          post.event.schedule.startTime !== undefined && {
            startTime: toGoogleTime(post.event.schedule.startTime as string),
          }),
        ...(post.event.schedule.endDate !== null &&
          post.event.schedule.endDate !== undefined && {
            endDate: toGoogleDate(post.event.schedule.endDate as string),
          }),
        ...(post.event.schedule.endTime !== null &&
          post.event.schedule.endTime !== undefined && {
            endTime: toGoogleTime(post.event.schedule.endTime as string),
          }),
      },
    };
  }

  // Add Offer details
  if (post.offer && post.topicType === "OFFER") {
    request.offer = {
      ...((post.offer.couponCode ?? "") !== "" && {
        couponCode: post.offer.couponCode ?? "",
      }),
      ...((post.offer.redeemOnlineUrl ?? "") !== "" && {
        redeemOnlineUrl: post.offer.redeemOnlineUrl ?? "",
      }),
      ...((post.offer.termsConditions ?? "") !== "" && {
        termsConditions: post.offer.termsConditions ?? "",
      }),
    };
  }

  // Add Media
  if (post.mediaItems && post.mediaItems.length > 0) {
    request.media = post.mediaItems.map((item) => ({
      mediaFormat: ((item.mediaFormat ?? "") !== ""
        ? (item.mediaFormat ?? "")
        : "PHOTO") as MediaItem["mediaFormat"],
      sourceUrl: item.googleUrl,
    }));
  }

  return request;
}
