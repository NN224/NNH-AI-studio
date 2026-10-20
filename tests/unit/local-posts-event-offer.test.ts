import { describe, expect, it } from "@jest/globals";
import { buildLocalPostBody, validatePostInput } from "@/lib/google/local-posts";

const ladiesNight = {
  title: "Ladies Night",
  startDate: "2026-10-22",
  startTime: "22:00",
  endDate: "2026-10-23",
  endTime: "03:00",
};

describe("event and offer local posts", () => {
  it("builds an EVENT body with Google date and time objects", () => {
    const body = buildLocalPostBody({ summary: "Join us", topicType: "EVENT", event: ladiesNight });
    expect(body.topicType).toBe("EVENT");
    expect(body.event).toEqual({
      title: "Ladies Night",
      schedule: {
        startDate: { year: 2026, month: 10, day: 22 },
        startTime: { hours: 22, minutes: 0 },
        endDate: { year: 2026, month: 10, day: 23 },
        endTime: { hours: 3, minutes: 0 },
      },
    });
    expect(body.offer).toBeUndefined();
  });

  it("builds an OFFER body with the offer and no button", () => {
    const body = buildLocalPostBody({
      summary: "20% off",
      topicType: "OFFER",
      event: { title: "Happy hour", startDate: "2026-10-22", endDate: "2026-10-31" },
      offer: { couponCode: "CAV20", termsConditions: " " },
      callToAction: { actionType: "BOOK", url: "https://example.com" },
    });
    expect(body.offer).toEqual({ couponCode: "CAV20" });
    expect(body.callToAction).toBeUndefined();
    expect(body.event?.schedule.startTime).toBeUndefined();
  });

  it("rejects an event that ends before it starts or has no title", () => {
    const backwards = validatePostInput({
      summary: "x",
      topicType: "EVENT",
      event: { ...ladiesNight, endDate: "2026-10-22", endTime: "21:00" },
    });
    expect(backwards.isValid).toBe(false);
    const untitled = validatePostInput({ summary: "x", topicType: "EVENT", event: { ...ladiesNight, title: " " } });
    expect(untitled.isValid).toBe(false);
  });

  it("accepts a same-day event and keeps standard posts unchanged", () => {
    const sameDay = validatePostInput({
      summary: "x",
      topicType: "EVENT",
      event: { title: "Live band", startDate: "2026-10-24", startTime: "22:00", endDate: "2026-10-24", endTime: "23:30" },
    });
    expect(sameDay.isValid).toBe(true);
    expect(buildLocalPostBody({ summary: "News" }).topicType).toBe("STANDARD");
  });
});
