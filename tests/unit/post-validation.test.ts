import { describe, expect, it } from "@jest/globals";
import { createPostSchema } from "@/lib/validations/post";

describe("createPostSchema scheduling", () => {
  const baseInput = {
    topicType: "STANDARD" as const,
    summary: "New update for our customers",
    ctaType: "NONE" as const,
    ctaUrl: "",
    scheduleMode: "now" as const,
    mediaItems: [],
    saveAsTemplate: false,
    timezone: "Asia/Dubai",
  };

  it("rejects scheduled posts when the datetime is blank", () => {
    const result = createPostSchema.safeParse({
      ...baseInput,
      scheduleMode: "scheduled",
      scheduledAt: "",
    });

    expect(result.success).toBe(false);
  });

  it("rejects scheduled posts when the datetime is in the past", () => {
    const result = createPostSchema.safeParse({
      ...baseInput,
      scheduleMode: "scheduled",
      scheduledAt: "2020-01-01T10:00",
    });

    expect(result.success).toBe(false);
  });

  it("accepts scheduled posts with a valid future datetime", () => {
    const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 16);

    const result = createPostSchema.safeParse({
      ...baseInput,
      scheduleMode: "scheduled",
      scheduledAt: futureDate,
    });

    expect(result.success).toBe(true);
  });

  it("rejects event posts when the content exceeds 750 characters", () => {
    const result = createPostSchema.safeParse({
      ...baseInput,
      topicType: "EVENT",
      summary: "a".repeat(751),
      eventTitle: "Open House",
      eventSchedule: {
        startDate: "2030-01-01",
      },
    });

    expect(result.success).toBe(false);
  });
});
