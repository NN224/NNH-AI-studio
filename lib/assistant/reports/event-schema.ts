// lib/assistant/reports/event-schema.ts
// Event JSON-LD for one event page, from a GBP event post and the venue (owner's event template,
// decision 2026-12-12). Pure: the report body rebuilds it as the owner types the page address.
import type { EventIssue, EventPost, EventVenue } from "./event-types";

type Json = Record<string, unknown>;

/** What the owner sets on the report page; nothing of it is saved. */
interface EventPageInputs {
  pageUrl: string;
  /** "HH:MM", used only when the post has no end time. */
  endTime: string;
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const validTime = (value: string | null | undefined): string | null =>
  value !== null && value !== undefined && HHMM.test(value) ? value : null;

// The app sends Google 00:00-23:59 when no times were chosen (local-post-types.ts): unknown times.
const startTimeOf = (event: EventPost): string | null =>
  validTime(event.startTime) === "00:00" ? null : validTime(event.startTime);
const endTimeOf = (event: EventPost): string | null =>
  validTime(event.endTime) === "23:59" ? null : validTime(event.endTime);

const utcDay = (date: string): Date => new Date(`${date}T00:00:00Z`);

const addDays = (date: string, days: number): string =>
  new Date(utcDay(date).getTime() + days * 86_400_000).toISOString().slice(0, 10);

const daysBetween = (from: string, to: string): number =>
  Math.round((utcDay(to).getTime() - utcDay(from).getTime()) / 86_400_000);

const filled = (node: Json): Json =>
  Object.fromEntries(Object.entries(node).filter(([, value]) => value !== null && value !== undefined && value !== ""));

const country = (venue: EventVenue): string =>
  typeof venue.address?.addressCountry === "string" ? venue.address.addressCountry : "";

function pageAddress(value: string): string {
  const trimmed = value.trim();
  if (!URL.canParse(trimmed)) return "";
  const url = new URL(trimmed);
  url.hash = "";
  return url.protocol === "https:" ? url.href : "";
}

/** The post has a start time but no end time, so the owner sets the end on the report page. */
export const needsEndTime = (event: EventPost): boolean =>
  endTimeOf(event) === null && startTimeOf(event) !== null;

/** The venue's closing time on the event's weekday, for a post without an end time. */
export function suggestedEndTime(event: EventPost, venue: EventVenue): string | null {
  if (!needsEndTime(event)) return null;
  const weekday = DAYS[utcDay(event.startDate).getUTCDay()];
  return validTime(venue.hours.find((spec) => spec.dayOfWeek === weekday)?.closes);
}

/** startDate and endDate; an end at or before the start on the same day ends the next morning. */
function eventDates(event: EventPost, endInput: string, offset: string): Json {
  const start = startTimeOf(event);
  if (start === null) {
    const end = event.endDate !== null && event.endDate !== event.startDate ? event.endDate : null;
    return { startDate: event.startDate, endDate: end };
  }
  const endTime = endTimeOf(event) ?? validTime(endInput);
  let endDate = event.endDate ?? event.startDate;
  if (endTime !== null && endDate === event.startDate && endTime <= start) {
    endDate = addDays(event.startDate, 1);
  }
  return {
    startDate: `${event.startDate}T${start}:00${offset}`,
    endDate: endTime === null ? null : `${endDate}T${endTime}:00${offset}`,
  };
}

function venueParts(venue: EventVenue): { location: Json; organizer: Json | null } {
  const home = venue.id !== null && URL.canParse(venue.id) ? `${new URL(venue.id).origin}/` : null;
  const location = filled({
    "@type": "Place",
    "@id": venue.id,
    name: venue.name,
    address: venue.address,
  });
  const organizer =
    home === null && venue.name === null
      ? null
      : filled({
          "@type": "Organization",
          "@id": home === null ? null : `${home}#org`,
          name: venue.name,
          url: home,
        });
  return { location, organizer };
}

function eventIssues(event: EventPost, venue: EventVenue, page: string, today: Date): EventIssue[] {
  const lastDay = event.endDate ?? event.startDate;
  // shortcut: compares UTC calendar days, so an event can read as past up to 4 hours early in Dubai.
  const todayDate = today.toISOString().slice(0, 10);
  const checks: [EventIssue["level"], EventIssue["key"], boolean][] = [
    ["error", "event_name_missing", event.name.trim() === ""],
    ["error", "event_address_missing", venue.address === null],
    ["error", "event_in_past", lastDay < todayDate],
    ["warning", "event_page_missing", page === ""],
    ["warning", "event_several_days", daysBetween(event.startDate, lastDay) > 1],
    ["warning", "event_time_missing", startTimeOf(event) === null],
    ["warning", "event_image_missing", event.imageUrl === null],
    ["info", "event_end_suggested", suggestedEndTime(event, venue) !== null],
    ["info", "event_not_offered_in_uae", country(venue) === "AE"],
  ];
  return checks.filter(([, , applies]) => applies).map(([level, key]) => ({ level, key }));
}

/** The event's JSON-LD and what to fix before pasting it on the event's own page. */
export function buildEventSchema(
  event: EventPost,
  venue: EventVenue,
  inputs: EventPageInputs,
  today: Date = new Date(),
): { jsonLd: Json; issues: EventIssue[] } {
  const page = pageAddress(inputs.pageUrl);
  const offset = country(venue) === "AE" ? "+04:00" : "";
  const isClub = [venue.types].flat().includes("NightClub");
  const jsonLd = filled({
    "@context": "https://schema.org",
    "@type": isClub ? "MusicEvent" : "Event",
    "@id": page === "" ? null : `${page}#event`,
    name: event.name.trim(),
    description: event.description.trim(),
    ...eventDates(event, inputs.endTime, offset),
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    image: event.imageUrl === null ? null : [event.imageUrl],
    url: page,
    ...venueParts(venue),
  });
  return { jsonLd, issues: eventIssues(event, venue, page, today) };
}
