import { describe, expect, it } from "@jest/globals";
import {
  sanitizeRatingClaims,
  sanitizePostClaims,
} from "@/lib/services/daily-brief-service";

describe("sanitizeRatingClaims", () => {
  const realRating = 4.3;

  it("replaces N.N-star when differing from real rating", () => {
    const input = "Visit us today and experience our 4.6-star rating!";
    const output = sanitizeRatingClaims(input, realRating);
    expect(output).toBe("Visit us today and experience our 4.3-star rating!");
  });

  it("replaces N.N star when differing from real rating", () => {
    const input =
      "Proudly serving the community with a 4.8 star rating across the board.";
    const output = sanitizeRatingClaims(input, realRating);
    expect(output).toBe(
      "Proudly serving the community with a 4.3 star rating across the board.",
    );
  });

  it("replaces N.N stars when differing from real rating", () => {
    const input =
      "Thanks to our loyal customers, we are rated 4.9 stars on Google!";
    const output = sanitizeRatingClaims(input, realRating);
    expect(output).toBe(
      "Thanks to our loyal customers, we are rated 4.3 stars on Google!",
    );
  });

  it("replaces N.N-stars hyphenated plural when differing from real rating", () => {
    const input = "Join our 4.7-stars community today.";
    const output = sanitizeRatingClaims(input, realRating);
    expect(output).toBe("Join our 4.3-stars community today.");
  });

  it("preserves rating claim when it already matches the real rating", () => {
    const input = "Celebrate our 4.3-star rating with a special discount.";
    const output = sanitizeRatingClaims(input, realRating);
    expect(output).toBe(
      "Celebrate our 4.3-star rating with a special discount.",
    );
  });

  it("replaces multiple fabricated claims in a single post", () => {
    const input =
      "Our 4.6-star rating speaks for itself. Come see why we have 4.8 stars!";
    const output = sanitizeRatingClaims(input, realRating);
    expect(output).toBe(
      "Our 4.3-star rating speaks for itself. Come see why we have 4.3 stars!",
    );
  });

  it("works when real rating is passed as a string", () => {
    const input = "Our 4.8-star rating is unbeatable.";
    const output = sanitizeRatingClaims(input, "4.3");
    expect(output).toBe("Our 4.3-star rating is unbeatable.");
  });

  it("rounds real rating to 1 decimal place", () => {
    const input = "With a 4.8-star rating, we lead the area.";
    const output = sanitizeRatingClaims(input, 4.34);
    expect(output).toBe("With a 4.3-star rating, we lead the area.");
  });

  it("returns content unchanged when real rating is null or undefined", () => {
    const input = "Enjoy our 4.6-star rating.";
    expect(sanitizeRatingClaims(input, null)).toBe(input);
    expect(sanitizeRatingClaims(input, undefined)).toBe(input);
    expect(sanitizeRatingClaims(input, "")).toBe(input);
  });

  it("preserves non-decimal phrases like 5-star review or 5-star service", () => {
    const input =
      "Thank you for every 5-star review and 5-star service feedback!";
    const output = sanitizeRatingClaims(input, realRating);
    expect(output).toBe(input);
  });

  it("handles case insensitivity for STAR and Stars", () => {
    const input = "Our 4.8-STAR rating and 4.7 Stars service.";
    const output = sanitizeRatingClaims(input, realRating);
    expect(output).toBe("Our 4.3-STAR rating and 4.3 Stars service.");
  });

  it("returns empty string when input content is empty", () => {
    expect(sanitizeRatingClaims("", realRating)).toBe("");
  });

  it("exports sanitizePostClaims as an alias to sanitizeRatingClaims", () => {
    expect(sanitizePostClaims).toBe(sanitizeRatingClaims);
  });
});
