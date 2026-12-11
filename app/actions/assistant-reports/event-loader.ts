// app/actions/assistant-reports/event-loader.ts
// The event schema report: the profile's recent event posts and the venue they link to. No model.
import "server-only";
import { and, desc, eq, isNotNull, ne } from "drizzle-orm";
import { posts } from "@/lib/db/schema";
import type { ActionContext } from "@/lib/safe-action";
import { UserFacingError } from "@/lib/errors";
import type {
  EventPost,
  EventSchemaContent,
  EventVenue,
} from "@/lib/assistant/reports/event-types";
import type { SchemaReportContent } from "@/lib/assistant/reports/types";
import { loadSchemaContent } from "./data-loaders";
import type { LoadedReport } from "./factory";

// English value of action_errors.event_schema_no_posts, translated by the safe-action wrapper.
const NO_EVENT_POSTS =
  "This profile has no event posts yet. Publish an event post on Google, then try again. Nothing was saved.";

const RECENT_EVENT_POSTS = 10;

type PostRow = Pick<typeof posts.$inferSelect, "id" | "summary" | "event" | "mediaItems">;

function toEventPost(row: PostRow): EventPost | null {
  const schedule = row.event?.schedule;
  const startDate = schedule?.startDate ?? "";
  if (row.event === null || schedule === undefined || startDate === "") return null;
  const photo = (row.mediaItems ?? []).find(
    (item) => item.mediaFormat === "PHOTO" && item.googleUrl.startsWith("https://"),
  );
  return {
    postId: row.id,
    name: row.event.title ?? "",
    description: row.summary,
    startDate,
    startTime: schedule.startTime ?? null,
    endDate: schedule.endDate ?? null,
    endTime: schedule.endTime ?? null,
    imageUrl: photo?.googleUrl ?? null,
  };
}

/** The venue part of the LocalBusiness JSON-LD, so a hidden address stays hidden here too. */
function toEventVenue({ jsonLd }: SchemaReportContent): EventVenue {
  const str = (value: unknown): string | null => (typeof value === "string" ? value : null);
  const hours = Array.isArray(jsonLd.openingHoursSpecification)
    ? jsonLd.openingHoursSpecification.flatMap((spec: Record<string, unknown>) =>
        typeof spec.dayOfWeek === "string" && typeof spec.opens === "string" && typeof spec.closes === "string"
          ? [{ dayOfWeek: spec.dayOfWeek, opens: spec.opens, closes: spec.closes }]
          : [],
      )
    : [];
  const types = jsonLd["@type"];
  return {
    id: str(jsonLd["@id"]),
    name: str(jsonLd.name),
    types: typeof types === "string" || Array.isArray(types) ? types : "LocalBusiness",
    address:
      typeof jsonLd.address === "object" && jsonLd.address !== null
        ? (jsonLd.address as Record<string, unknown>)
        : null,
    hours,
  };
}

export async function loadEventSchemaContent(
  ctx: ActionContext,
  locationId: string,
): Promise<LoadedReport<EventSchemaContent>> {
  const [venueReport, rows] = await Promise.all([
    loadSchemaContent(ctx, locationId),
    ctx.db
      .select({
        id: posts.id,
        summary: posts.summary,
        event: posts.event,
        mediaItems: posts.mediaItems,
      })
      .from(posts)
      .where(
        and(
          eq(posts.locationId, locationId),
          eq(posts.topicType, "EVENT"),
          isNotNull(posts.event),
          ne(posts.state, "REJECTED"),
        ),
      )
      .orderBy(desc(posts.createdAt))
      .limit(RECENT_EVENT_POSTS),
  ]);
  const events = rows.flatMap((row) => toEventPost(row) ?? []);
  if (events.length === 0) throw new UserFacingError(NO_EVENT_POSTS);
  return { content: { venue: toEventVenue(venueReport.content), events } };
}
