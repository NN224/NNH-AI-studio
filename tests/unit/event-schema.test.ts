import { describe, expect, it } from "@jest/globals";
import {
  buildEventSchema,
  needsEndTime,
  suggestedEndTime,
} from "@/lib/assistant/reports/event-schema";
import type { EventPost, EventVenue } from "@/lib/assistant/reports/event-types";
import { parseReportBody } from "@/lib/assistant/reports/types";

const TODAY = new Date("2026-12-12T10:00:00Z");

const VENUE: EventVenue = {
  id: "https://club.example/#nightclub",
  name: "Club One",
  types: ["NightClub", "BarOrPub"],
  address: {
    "@type": "PostalAddress",
    streetAddress: "Building 1, Sheikh Zayed Road",
    addressLocality: "Dubai",
    addressCountry: "AE",
  },
  hours: [{ dayOfWeek: "Thursday", opens: "22:00", closes: "04:00" }],
};

// 2026-12-31 is a Thursday.
const NYE: EventPost = {
  postId: "p1",
  name: "New Year's Eve",
  description: "DJ sets until late.",
  startDate: "2026-12-31",
  startTime: "22:00",
  endDate: null,
  endTime: null,
  imageUrl: "https://lh3.googleusercontent.com/p/abc",
};

const PAGE = { pageUrl: "https://club.example/events/nye-2026", endTime: "04:00" };

describe("buildEventSchema", () => {
  it("builds the owner's event template, linked to the venue and organization", () => {
    const { jsonLd, issues } = buildEventSchema(NYE, VENUE, PAGE, TODAY);
    expect(jsonLd).toEqual({
      "@context": "https://schema.org",
      "@type": "MusicEvent",
      "@id": "https://club.example/events/nye-2026#event",
      name: "New Year's Eve",
      description: "DJ sets until late.",
      startDate: "2026-12-31T22:00:00+04:00",
      endDate: "2027-01-01T04:00:00+04:00",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      eventStatus: "https://schema.org/EventScheduled",
      image: ["https://lh3.googleusercontent.com/p/abc"],
      url: "https://club.example/events/nye-2026",
      location: {
        "@type": "Place",
        "@id": "https://club.example/#nightclub",
        name: "Club One",
        address: VENUE.address,
      },
      organizer: {
        "@type": "Organization",
        "@id": "https://club.example/#org",
        name: "Club One",
        url: "https://club.example/",
      },
    });
    expect(issues).toEqual([
      { level: "info", key: "event_end_suggested" },
      { level: "info", key: "event_not_offered_in_uae" },
    ]);
  });

  it("suggests the end from the closing time of the event's weekday", () => {
    expect(needsEndTime(NYE)).toBe(true);
    expect(suggestedEndTime(NYE, VENUE)).toBe("04:00");
    expect(suggestedEndTime({ ...NYE, startDate: "2027-01-01" }, VENUE)).toBeNull();
    expect(suggestedEndTime({ ...NYE, endTime: "03:00" }, VENUE)).toBeNull();
    // 23:59 is what the app sends Google when no end time was picked.
    expect(suggestedEndTime({ ...NYE, endDate: "2026-12-31", endTime: "23:59" }, VENUE)).toBe("04:00");
  });

  it("keeps the post's own end and never invents a time", () => {
    const own = buildEventSchema({ ...NYE, endDate: "2027-01-01", endTime: "03:00" }, VENUE, PAGE, TODAY);
    expect(own.jsonLd.endDate).toBe("2027-01-01T03:00:00+04:00");
    // 00:00 is what the app sends Google when no time was picked.
    const noTime = buildEventSchema({ ...NYE, startTime: "00:00" }, VENUE, PAGE, TODAY);
    expect(noTime.jsonLd.startDate).toBe("2026-12-31");
    expect(noTime.jsonLd).not.toHaveProperty("endDate");
    expect(noTime.issues).toContainEqual({ level: "warning", key: "event_time_missing" });
  });

  it("blocks a hidden address, a missing title and a past event", () => {
    const { issues } = buildEventSchema(
      { ...NYE, name: " ", startDate: "2026-12-01" },
      { ...VENUE, address: null },
      PAGE,
      TODAY,
    );
    expect(issues.filter((issue) => issue.level === "error").map((issue) => issue.key)).toEqual([
      "event_name_missing",
      "event_address_missing",
      "event_in_past",
    ]);
  });

  it("drops a page address that is not https and warns about it", () => {
    const { jsonLd, issues } = buildEventSchema(NYE, VENUE, { ...PAGE, pageUrl: "javascript:alert(1)" }, TODAY);
    expect(jsonLd).not.toHaveProperty("@id");
    expect(jsonLd).not.toHaveProperty("url");
    expect(issues).toContainEqual({ level: "warning", key: "event_page_missing" });
  });

  it("warns about a post that spans several days and a missing photo", () => {
    const { issues } = buildEventSchema({ ...NYE, endDate: "2027-01-28", imageUrl: null }, VENUE, PAGE, TODAY);
    expect(issues).toContainEqual({ level: "warning", key: "event_several_days" });
    expect(issues).toContainEqual({ level: "warning", key: "event_image_missing" });
  });

  it("uses Event and no Dubai offset for a venue outside the UAE", () => {
    const venue = { ...VENUE, types: "Restaurant", address: { addressCountry: "SA" } };
    const { jsonLd, issues } = buildEventSchema(NYE, venue, PAGE, TODAY);
    expect(jsonLd["@type"]).toBe("Event");
    expect(jsonLd.startDate).toBe("2026-12-31T22:00:00");
    expect(issues).not.toContainEqual({ level: "info", key: "event_not_offered_in_uae" });
  });

  it("is stored as an event_schema report", () => {
    expect(parseReportBody("event_schema", { venue: VENUE, events: [NYE] })?.kind).toBe("event_schema");
    expect(parseReportBody("event_schema", { venue: VENUE, events: [] })).toBeNull();
  });
});
