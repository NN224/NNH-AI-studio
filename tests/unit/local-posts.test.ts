import { describe, expect, it } from "@jest/globals";
import {
  buildLocalPostBody,
  validatePostInput,
} from "@/lib/google/local-posts";

describe("buildLocalPostBody", () => {
  it("builds a standard post with summary and default language code", () => {
    const post = buildLocalPostBody({
      summary: "Visit our new branch in downtown Dubai!",
    });

    expect(post).toEqual({
      summary: "Visit our new branch in downtown Dubai!",
      topicType: "STANDARD",
      languageCode: "en",
    });
    expect(post.media).toBeUndefined();
    expect(post.callToAction).toBeUndefined();
  });

  it("uses custom languageCode if provided", () => {
    const post = buildLocalPostBody({
      summary: "زوروا فرعنا الجديد في دبي!",
      languageCode: "ar",
    });

    expect(post.languageCode).toBe("ar");
  });

  it("includes media array only when imageUrl is provided", () => {
    const postWithImage = buildLocalPostBody({
      summary: "Grand opening event!",
      imageUrl: "https://example.com/images/store.jpg",
    });

    expect(postWithImage.media).toEqual([
      {
        mediaFormat: "PHOTO",
        sourceUrl: "https://example.com/images/store.jpg",
      },
    ]);

    const postWithoutImage = buildLocalPostBody({
      summary: "Grand opening event!",
      imageUrl: "",
    });

    expect(postWithoutImage.media).toBeUndefined();
  });

  it("includes callToAction with actionType and url for actions that require a url", () => {
    const post = buildLocalPostBody({
      summary: "Book an appointment today",
      callToAction: {
        actionType: "BOOK",
        url: "https://example.com/book",
      },
    });

    expect(post.callToAction).toEqual({
      actionType: "BOOK",
      url: "https://example.com/book",
    });
  });

  it("omits url for CALL action type", () => {
    const post = buildLocalPostBody({
      summary: "Call us today to learn more",
      callToAction: {
        actionType: "CALL",
        url: "https://example.com/should-be-omitted",
      },
    });

    expect(post.callToAction).toEqual({
      actionType: "CALL",
    });
    expect(post.callToAction?.url).toBeUndefined();
  });

  it("ignores NONE or empty actionType", () => {
    const post = buildLocalPostBody({
      summary: "Just a standard announcement",
      callToAction: {
        actionType: "NONE",
        url: "https://example.com",
      },
    });

    expect(post.callToAction).toBeUndefined();
  });
});

describe("validatePostInput", () => {
  it("validates valid post input with all fields", () => {
    const result = validatePostInput({
      summary: "Valid post content",
      imageUrl: "https://images.unsplash.com/photo-1",
      callToAction: {
        actionType: "LEARN_MORE",
        url: "https://example.com/details",
      },
    });

    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("rejects empty summary", () => {
    const emptyResult = validatePostInput({
      summary: "   ",
    });

    expect(emptyResult.isValid).toBe(false);
    expect(emptyResult.errors).toContain("Post summary is required");
  });

  it("rejects summary exceeding 1500 characters", () => {
    const longSummary = "a".repeat(1501);
    const result = validatePostInput({
      summary: longSummary,
    });

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain(
      "Post summary cannot exceed 1500 characters",
    );
  });

  it("accepts summary at 1500 characters limit", () => {
    const validLongSummary = "a".repeat(1500);
    const result = validatePostInput({
      summary: validLongSummary,
    });

    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("requires HTTPS for image URL", () => {
    const httpResult = validatePostInput({
      summary: "Check out our store",
      imageUrl: "http://example.com/image.jpg",
    });

    expect(httpResult.isValid).toBe(false);
    expect(httpResult.errors).toContain("Image URL must use HTTPS protocol");

    const invalidResult = validatePostInput({
      summary: "Check out our store",
      imageUrl: "not-a-valid-url",
    });

    expect(invalidResult.isValid).toBe(false);
    expect(invalidResult.errors).toContain("Image URL is invalid");
  });

  it("validates call to action url requiring http or https", () => {
    const validHttpResult = validatePostInput({
      summary: "Check out our store",
      callToAction: {
        actionType: "LEARN_MORE",
        url: "http://example.com",
      },
    });
    expect(validHttpResult.isValid).toBe(true);

    const validHttpsResult = validatePostInput({
      summary: "Check out our store",
      callToAction: {
        actionType: "LEARN_MORE",
        url: "https://example.com",
      },
    });
    expect(validHttpsResult.isValid).toBe(true);

    const invalidProtocolResult = validatePostInput({
      summary: "Check out our store",
      callToAction: {
        actionType: "LEARN_MORE",
        url: "ftp://example.com",
      },
    });
    expect(invalidProtocolResult.isValid).toBe(false);
    expect(invalidProtocolResult.errors).toContain(
      "Button URL must use HTTP or HTTPS protocol",
    );

    const missingUrlResult = validatePostInput({
      summary: "Check out our store",
      callToAction: {
        actionType: "SIGN_UP",
        url: "",
      },
    });
    expect(missingUrlResult.isValid).toBe(false);
    expect(missingUrlResult.errors).toContain(
      "URL is required for button type: SIGN_UP",
    );
  });

  it("allows CALL action without a url", () => {
    const result = validatePostInput({
      summary: "Call our customer service",
      callToAction: {
        actionType: "CALL",
      },
    });

    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });
});
