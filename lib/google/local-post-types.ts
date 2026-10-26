/**
 * Event and Offer helpers for Google Business Profile v4 localPosts.
 *
 * Google uses `event.title` and `event.schedule` for both EVENT and OFFER
 * posts; OFFER adds the `offer` block and must not carry a callToAction.
 */

export type PostTopicType = "STANDARD" | "EVENT" | "OFFER";

/** Dates as `YYYY-MM-DD`, times as `HH:MM` (24h), in the venue's local time. */
export interface PostEventInput {
  title: string;
  startDate: string;
  startTime?: string;
  endDate: string;
  endTime?: string;
}

export interface PostOfferInput {
  couponCode?: string;
  redeemOnlineUrl?: string;
  termsConditions?: string;
}

export interface GoogleDate {
  year: number;
  month: number;
  day: number;
}

export interface GoogleTimeOfDay {
  hours: number;
  minutes: number;
}

export interface GoogleLocalPostEvent {
  title: string;
  schedule: {
    startDate: GoogleDate;
    startTime?: GoogleTimeOfDay;
    endDate: GoogleDate;
    endTime?: GoogleTimeOfDay;
  };
}

export interface GoogleLocalPostOffer {
  couponCode?: string;
  redeemOnlineUrl?: string;
  termsConditions?: string;
}

const EVENT_TITLE_MAX = 58;

export function toGoogleDate(value: string): GoogleDate {
  const [year, month, day] = value.split("-").map(Number);
  return { year, month, day };
}

export function toGoogleTime(value: string): GoogleTimeOfDay {
  const [hours, minutes] = value.split(":").map(Number);
  return { hours, minutes };
}

function hasText(value: string | undefined): value is string {
  return value !== undefined && value.trim() !== "";
}

export function buildGoogleEvent(event: PostEventInput): GoogleLocalPostEvent {
  return {
    title: event.title.trim(),
    schedule: {
      startDate: toGoogleDate(event.startDate),
      // Without times Google reads both ends as 00:00, so a one-day offer has zero length
      // and is rejected as INVALID_ARGUMENT; missing times cover the whole day instead.
      startTime: toGoogleTime(
        hasText(event.startTime) ? event.startTime : "00:00",
      ),
      endDate: toGoogleDate(event.endDate),
      endTime: toGoogleTime(hasText(event.endTime) ? event.endTime : "23:59"),
    },
  };
}

export function buildGoogleOffer(
  offer: PostOfferInput | null | undefined,
): GoogleLocalPostOffer {
  const entries = Object.entries(offer ?? {}).flatMap(([key, value]) =>
    typeof value === "string" && value.trim() !== ""
      ? [[key, value.trim()] as const]
      : [],
  );
  return Object.fromEntries(entries) as GoogleLocalPostOffer;
}

/** `YYYY-MM-DDTHH:MM`; a missing time counts as start/end of day. */
function toSortableMoment(
  date: string,
  time: string | undefined,
  end: boolean,
): string {
  return `${date}T${hasText(time) ? time : end ? "23:59" : "00:00"}`;
}

export function validateEventOffer(
  topicType: PostTopicType,
  event: PostEventInput | null | undefined,
): string[] {
  if (topicType === "STANDARD") return [];
  if (event === null || event === undefined) {
    return ["Title and dates are required for events and offers"];
  }
  const errors: string[] = [];
  const title = event.title.trim();
  if (title === "") errors.push("Title is required for events and offers");
  if (title.length > EVENT_TITLE_MAX) {
    errors.push(`Title cannot exceed ${EVENT_TITLE_MAX} characters`);
  }
  const start = toSortableMoment(event.startDate, event.startTime, false);
  const end = toSortableMoment(event.endDate, event.endTime, true);
  if (end < start) errors.push("End date must be after the start date");
  return errors;
}
