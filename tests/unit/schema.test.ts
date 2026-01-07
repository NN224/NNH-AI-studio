/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║   🧪 Database Schema Tests - NNH AI Studio                              ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

import { describe, it, expect } from "@jest/globals";
import { z } from "zod";

// Schema validation tests (without importing actual schema to avoid DB connection)
describe("Database Schema Validation", () => {
  describe("Business Profile Schema", () => {
    const businessProfileSchema = z.object({
      id: z.string().uuid(),
      userId: z.string().uuid(),
      name: z.string().min(1).max(255),
      createdAt: z.date(),
      updatedAt: z.date(),
    });

    it("should validate correct business profile", () => {
      const profile = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        userId: "550e8400-e29b-41d4-a716-446655440001",
        name: "Test Business",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      expect(businessProfileSchema.safeParse(profile).success).toBe(true);
    });

    it("should reject invalid UUID", () => {
      const profile = {
        id: "not-a-uuid",
        userId: "550e8400-e29b-41d4-a716-446655440001",
        name: "Test Business",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      expect(businessProfileSchema.safeParse(profile).success).toBe(false);
    });

    it("should reject empty name", () => {
      const profile = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        userId: "550e8400-e29b-41d4-a716-446655440001",
        name: "",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      expect(businessProfileSchema.safeParse(profile).success).toBe(false);
    });
  });

  describe("Location Schema", () => {
    const locationSchema = z.object({
      id: z.string().uuid(),
      accountId: z.string().uuid(),
      googleLocationId: z.string().optional(),
      name: z.string().min(1),
      address: z.string().optional(),
      phone: z.string().optional(),
      website: z.string().url().optional().nullable(),
      latitude: z.number().min(-90).max(90).optional(),
      longitude: z.number().min(-180).max(180).optional(),
    });

    it("should validate correct location", () => {
      const location = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        accountId: "550e8400-e29b-41d4-a716-446655440001",
        name: "Main Office",
        address: "123 Test St",
        latitude: 25.2048,
        longitude: 55.2708,
      };

      expect(locationSchema.safeParse(location).success).toBe(true);
    });

    it("should reject invalid latitude", () => {
      const location = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        accountId: "550e8400-e29b-41d4-a716-446655440001",
        name: "Main Office",
        latitude: 100, // Invalid - max is 90
      };

      expect(locationSchema.safeParse(location).success).toBe(false);
    });

    it("should reject invalid website URL", () => {
      const location = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        accountId: "550e8400-e29b-41d4-a716-446655440001",
        name: "Main Office",
        website: "not-a-url",
      };

      expect(locationSchema.safeParse(location).success).toBe(false);
    });
  });

  describe("Review Schema", () => {
    const reviewSchema = z.object({
      id: z.string().uuid(),
      locationId: z.string().uuid(),
      googleReviewId: z.string(),
      rating: z.number().int().min(1).max(5),
      comment: z.string().optional(),
      reviewerName: z.string(),
      reviewerPhotoUrl: z.string().url().optional().nullable(),
      reviewDate: z.date(),
      replyText: z.string().optional().nullable(),
      replyDate: z.date().optional().nullable(),
    });

    it("should validate correct review", () => {
      const review = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        locationId: "550e8400-e29b-41d4-a716-446655440001",
        googleReviewId: "google_review_123",
        rating: 5,
        comment: "Great service!",
        reviewerName: "John Doe",
        reviewDate: new Date(),
      };

      expect(reviewSchema.safeParse(review).success).toBe(true);
    });

    it("should reject rating below 1", () => {
      const review = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        locationId: "550e8400-e29b-41d4-a716-446655440001",
        googleReviewId: "google_review_123",
        rating: 0,
        reviewerName: "John Doe",
        reviewDate: new Date(),
      };

      expect(reviewSchema.safeParse(review).success).toBe(false);
    });

    it("should reject rating above 5", () => {
      const review = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        locationId: "550e8400-e29b-41d4-a716-446655440001",
        googleReviewId: "google_review_123",
        rating: 6,
        reviewerName: "John Doe",
        reviewDate: new Date(),
      };

      expect(reviewSchema.safeParse(review).success).toBe(false);
    });

    it("should reject decimal rating", () => {
      const review = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        locationId: "550e8400-e29b-41d4-a716-446655440001",
        googleReviewId: "google_review_123",
        rating: 4.5,
        reviewerName: "John Doe",
        reviewDate: new Date(),
      };

      expect(reviewSchema.safeParse(review).success).toBe(false);
    });
  });

  describe("Post Schema", () => {
    const postSchema = z.object({
      id: z.string().uuid(),
      locationId: z.string().uuid(),
      content: z.string().min(1).max(1500),
      callToActionType: z
        .enum(["BOOK", "ORDER", "SHOP", "LEARN_MORE", "SIGN_UP", "CALL"])
        .optional(),
      callToActionUrl: z.string().url().optional(),
      status: z.enum(["draft", "scheduled", "published", "failed"]),
      scheduledAt: z.date().optional(),
      publishedAt: z.date().optional(),
    });

    it("should validate correct post", () => {
      const post = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        locationId: "550e8400-e29b-41d4-a716-446655440001",
        content: "Check out our new products!",
        callToActionType: "SHOP" as const,
        callToActionUrl: "https://example.com/shop",
        status: "draft" as const,
      };

      expect(postSchema.safeParse(post).success).toBe(true);
    });

    it("should reject empty content", () => {
      const post = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        locationId: "550e8400-e29b-41d4-a716-446655440001",
        content: "",
        status: "draft" as const,
      };

      expect(postSchema.safeParse(post).success).toBe(false);
    });

    it("should reject invalid status", () => {
      const post = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        locationId: "550e8400-e29b-41d4-a716-446655440001",
        content: "Test content",
        status: "invalid_status",
      };

      expect(postSchema.safeParse(post).success).toBe(false);
    });

    it("should reject content over 1500 characters", () => {
      const post = {
        id: "550e8400-e29b-41d4-a716-446655440000",
        locationId: "550e8400-e29b-41d4-a716-446655440001",
        content: "a".repeat(1501),
        status: "draft" as const,
      };

      expect(postSchema.safeParse(post).success).toBe(false);
    });
  });
});
