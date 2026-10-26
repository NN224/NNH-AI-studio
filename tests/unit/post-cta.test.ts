import { describe, expect, it } from "@jest/globals";
import { buildLocalPostBody } from "@/lib/google/local-posts";
import {
  POST_CTA_TYPES,
  callToActionSchema,
  ctaNeedsUrl,
} from "@/lib/posts/post-cta";

describe("callToActionSchema", () => {
  it("accepts a link button with an https url", () => {
    const result = callToActionSchema.safeParse({
      actionType: "BOOK",
      url: " https://venue.ae/book ",
    });
    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      actionType: "BOOK",
      url: "https://venue.ae/book",
    });
  });

  it("accepts CALL without a url and drops any url sent with it", () => {
    expect(callToActionSchema.parse({ actionType: "CALL" })).toEqual({
      actionType: "CALL",
    });
    expect(
      callToActionSchema.parse({ actionType: "CALL", url: "https://x.ae" }),
    ).toEqual({ actionType: "CALL" });
  });

  it.each([
    ["missing url", { actionType: "ORDER" }],
    ["empty url", { actionType: "SHOP", url: "  " }],
    ["http url", { actionType: "LEARN_MORE", url: "http://venue.ae" }],
    ["not a url", { actionType: "SIGN_UP", url: "venue.ae" }],
    ["javascript url", { actionType: "BOOK", url: "javascript:alert(1)" }],
    ["unknown type", { actionType: "GET_OFFER", url: "https://venue.ae" }],
    ["NONE", { actionType: "NONE" }],
  ])("rejects %s", (_label, input) => {
    expect(callToActionSchema.safeParse(input).success).toBe(false);
  });

  it("needs a url for every type but CALL", () => {
    expect(POST_CTA_TYPES.filter(ctaNeedsUrl)).toEqual([
      "BOOK",
      "ORDER",
      "SHOP",
      "LEARN_MORE",
      "SIGN_UP",
    ]);
    expect(ctaNeedsUrl("NONE")).toBe(false);
  });
});

describe("call to action in the Google payload", () => {
  it("sends a link button with its url", () => {
    const cta = callToActionSchema.parse({
      actionType: "ORDER",
      url: "https://venue.ae/menu",
    });
    const body = buildLocalPostBody({
      summary: "Bon Appetit!",
      callToAction: cta,
    });
    expect(body.callToAction).toEqual({
      actionType: "ORDER",
      url: "https://venue.ae/menu",
    });
  });

  it("sends CALL with no url", () => {
    const cta = callToActionSchema.parse({ actionType: "CALL" });
    const body = buildLocalPostBody({ summary: "Call us", callToAction: cta });
    expect(body.callToAction).toEqual({ actionType: "CALL" });
  });

  it("keeps the button on an event post and drops it on an offer post", () => {
    const cta = { actionType: "BOOK", url: "https://venue.ae/book" };
    const event = {
      title: "Jazz night",
      startDate: "2026-11-01",
      endDate: "2026-11-01",
    };
    const eventBody = buildLocalPostBody({
      summary: "Live jazz",
      topicType: "EVENT",
      event,
      callToAction: cta,
    });
    const offerBody = buildLocalPostBody({
      summary: "20% off",
      topicType: "OFFER",
      event,
      callToAction: cta,
    });
    expect(eventBody.callToAction).toEqual(cta);
    expect(offerBody.callToAction).toBeUndefined();
  });
});
