import {
  buildGoogleEvent,
  buildGoogleOffer,
  validateEventOffer,
  type GoogleLocalPostEvent,
  type GoogleLocalPostOffer,
  type PostEventInput,
  type PostOfferInput,
  type PostTopicType,
} from "./local-post-types";

/**
 * Google Local Posts Helper
 *
 * Pure typed helpers for building and validating Google Business Profile
 * localPosts API requests (v4).
 */

export type PostCallToActionType =
  | "BOOK"
  | "ORDER"
  | "SHOP"
  | "LEARN_MORE"
  | "SIGN_UP"
  | "CALL";

export interface PostCallToActionInput {
  actionType?: string | null;
  url?: string | null;
}

export interface BuildLocalPostBodyInput {
  summary: string;
  callToAction?: PostCallToActionInput | null;
  imageUrl?: string | null;
  languageCode?: string | null;
  topicType?: PostTopicType;
  event?: PostEventInput | null;
  offer?: PostOfferInput | null;
}

export interface GoogleLocalPostMediaItem {
  mediaFormat: "PHOTO";
  sourceUrl: string;
}

export interface GoogleLocalPostCallToAction {
  actionType: string;
  url?: string;
}

export interface GoogleLocalPostBody {
  summary: string;
  topicType: PostTopicType;
  languageCode: string;
  callToAction?: GoogleLocalPostCallToAction;
  media?: GoogleLocalPostMediaItem[];
  event?: GoogleLocalPostEvent;
  offer?: GoogleLocalPostOffer;
}

export interface ValidatePostInputOptions {
  summary: string;
  callToAction?: PostCallToActionInput | null;
  imageUrl?: string | null;
  topicType?: PostTopicType;
  event?: PostEventInput | null;
}

export interface PostValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Validates post input according to Google Business Profile constraints:
 * - Summary: 1-1500 characters
 * - Image URL: must be valid HTTPS URL if provided
 * - CTA URL: must be valid HTTP/HTTPS URL if provided and required by actionType
 */
export function validatePostInput(
  input: ValidatePostInputOptions,
): PostValidationResult {
  const errors: string[] = [];

  const summary = input.summary ?? "";
  const trimmedSummary = summary.trim();

  if (trimmedSummary.length < 1) {
    errors.push("Post summary is required");
  } else if (summary.length > 1500) {
    errors.push("Post summary cannot exceed 1500 characters");
  }

  const imageUrl = input.imageUrl?.trim();
  if (imageUrl !== undefined && imageUrl !== null && imageUrl.length > 0) {
    try {
      const parsedUrl = new URL(imageUrl);
      if (parsedUrl.protocol !== "https:") {
        errors.push("Image URL must use HTTPS protocol");
      }
    } catch {
      errors.push("Image URL is invalid");
    }
  }

  errors.push(...validateEventOffer(input.topicType ?? "STANDARD", input.event));

  // Google rejects a callToAction on OFFER posts, so it is not validated there.
  const cta = input.topicType === "OFFER" ? null : input.callToAction;
  if (cta !== undefined && cta !== null) {
    const rawActionType = cta.actionType?.trim();
    if (
      rawActionType !== undefined &&
      rawActionType !== "" &&
      rawActionType !== "NONE" &&
      rawActionType !== "ACTION_TYPE_UNSPECIFIED"
    ) {
      if (rawActionType === "CALL") {
        // CALL action does not require or allow a URL on Google Business Profile
      } else {
        const ctaUrl = cta.url?.trim();
        if (ctaUrl === undefined || ctaUrl === null || ctaUrl.length === 0) {
          errors.push(`URL is required for button type: ${rawActionType}`);
        } else {
          try {
            const parsedCta = new URL(ctaUrl);
            if (
              parsedCta.protocol !== "http:" &&
              parsedCta.protocol !== "https:"
            ) {
              errors.push("Button URL must use HTTP or HTTPS protocol");
            }
          } catch {
            errors.push("Button URL is invalid");
          }
        }
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Builds the request body for Google Business Profile v4 localPosts API.
 * - topicType: STANDARD
 * - media: [{ mediaFormat: "PHOTO", sourceUrl }] only when imageUrl is given
 * - callToAction: { actionType, url } only for actions that need a url, CALL without url
 */
export function buildLocalPostBody(
  input: BuildLocalPostBodyInput,
): GoogleLocalPostBody {
  const summary = input.summary.trim();
  const languageCode =
    input.languageCode !== undefined &&
    input.languageCode !== null &&
    input.languageCode.trim().length > 0
      ? input.languageCode.trim()
      : "en";

  const topicType = input.topicType ?? "STANDARD";
  const hasEvent =
    topicType !== "STANDARD" && input.event !== null && input.event !== undefined;
  const body: GoogleLocalPostBody = {
    summary,
    topicType,
    languageCode,
    ...(hasEvent && input.event ? { event: buildGoogleEvent(input.event) } : {}),
    ...(topicType === "OFFER" ? { offer: buildGoogleOffer(input.offer) } : {}),
  };

  const imageUrl = input.imageUrl?.trim();
  if (imageUrl !== undefined && imageUrl !== null && imageUrl.length > 0) {
    body.media = [
      {
        mediaFormat: "PHOTO",
        sourceUrl: imageUrl,
      },
    ];
  }

  const cta = topicType === "OFFER" ? null : input.callToAction;
  if (cta !== undefined && cta !== null) {
    const actionType = cta.actionType?.trim();
    if (
      actionType !== undefined &&
      actionType !== "" &&
      actionType !== "NONE" &&
      actionType !== "ACTION_TYPE_UNSPECIFIED"
    ) {
      if (actionType === "CALL") {
        body.callToAction = {
          actionType: "CALL",
        };
      } else {
        const url = cta.url?.trim();
        if (url !== undefined && url !== null && url.length > 0) {
          body.callToAction = {
            actionType,
            url,
          };
        }
      }
    }
  }

  return body;
}
