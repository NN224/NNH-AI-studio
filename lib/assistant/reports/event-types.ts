// lib/assistant/reports/event-types.ts
// Stored content of the event schema report: the venue it links to and the profile's event posts.
// The JSON-LD itself is built at display time (event-schema.ts) from these and the page inputs.
import { z } from "zod";

const text = z.string().nullable();

/** One GBP event post as the sync stored it: dates "YYYY-MM-DD", times "HH:MM". */
const eventPost = z.object({
  postId: z.string(),
  name: z.string(),
  description: z.string(),
  startDate: z.string(),
  startTime: text,
  endDate: text,
  endTime: text,
  imageUrl: text,
});
export type EventPost = z.infer<typeof eventPost>;

/** The venue, taken from the LocalBusiness JSON-LD the schema report builds. */
const eventVenue = z.object({
  /** The venue `@id` (`<origin>/#nightclub`), or null without a website. */
  id: text,
  name: text,
  types: z.union([z.string(), z.array(z.string())]),
  /** PostalAddress, or null when the address is hidden or missing. */
  address: z.record(z.string(), z.unknown()).nullable(),
  /** Regular weekly hours, to suggest an end time. */
  hours: z.array(z.object({ dayOfWeek: z.string(), opens: z.string(), closes: z.string() })),
});
export type EventVenue = z.infer<typeof eventVenue>;

export const eventSchemaContent = z.object({
  venue: eventVenue,
  events: z.array(eventPost).min(1),
});
export type EventSchemaContent = z.infer<typeof eventSchemaContent>;

export type EventIssueKey =
  // errors: block copying
  | "event_name_missing"
  | "event_address_missing"
  | "event_in_past"
  // warnings
  | "event_page_missing"
  | "event_several_days"
  | "event_time_missing"
  | "event_image_missing"
  // notes
  | "event_end_suggested"
  | "event_not_offered_in_uae";

export interface EventIssue {
  level: "error" | "warning" | "info";
  key: EventIssueKey;
}
