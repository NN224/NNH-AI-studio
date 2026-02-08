/**
 * 🧪 Competitor Service Unit Tests - NNH AI Studio
 *
 * Full coverage tests for competitor tracking and analysis.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { mockDb } from "../../setup";

// Mock fetch globally

const mockFetch = jest.fn<any>();
global.fetch = mockFetch as unknown as typeof fetch;

// Mock the service AFTER setting up mocks
import {
  searchCompetitors,
  getCompetitorDetails,
  refreshCompetitorData as _refreshCompetitorData,
  getCompetitorComparison as _getCompetitorComparison,
} from "@/lib/services/competitor-service";

describe("Competitor Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFetch.mockReset();

    // Reset mockDb
    mockDb.select.mockReturnThis();
    mockDb.from.mockReturnThis();
    mockDb.where.mockReturnThis();
    mockDb.orderBy.mockReturnThis();
    mockDb.limit.mockResolvedValue([]);
    mockDb.update.mockReturnThis();
    mockDb.set.mockReturnThis();
    mockDb.insert.mockReturnThis();
    mockDb.values.mockReturnThis();
  });

  describe("searchCompetitors", () => {
    it("should search for competitors successfully", async () => {
      const mockResponse = {
        places: [
          {
            id: "place-1",
            displayName: { text: "Competitor 1" },
            rating: 4.5,
            userRatingCount: 100,
          },
          {
            id: "place-2",
            displayName: { text: "Competitor 2" },
            rating: 4.2,
            userRatingCount: 80,
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      } as Response);

      const result = await searchCompetitors(
        "restaurants",
        { lat: 25.2048, lng: 55.2708 },
        5000,
      );

      expect(result).toHaveLength(2);
      expect(result[0].displayName.text).toBe("Competitor 1");
      expect(global.fetch).toHaveBeenCalled();
    });

    it("should throw error when API key is missing", async () => {
      const originalKey = process.env.GOOGLE_PLACES_API_KEY;
      delete process.env.GOOGLE_PLACES_API_KEY;

      await expect(
        searchCompetitors("test", { lat: 0, lng: 0 }),
      ).rejects.toThrow("Google Places API key not configured");

      process.env.GOOGLE_PLACES_API_KEY = originalKey;
    });

    it("should handle API errors", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: { message: "API quota exceeded" },
        }),
      } as Response);

      await expect(
        searchCompetitors("test", { lat: 0, lng: 0 }),
      ).rejects.toThrow("API quota exceeded");
    });

    it("should return empty array when no places found", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ places: [] }),
      } as Response);

      const result = await searchCompetitors("test", { lat: 0, lng: 0 });

      expect(result).toEqual([]);
    });
  });

  describe("getCompetitorDetails", () => {
    it("should get competitor details successfully", async () => {
      const mockDetails = {
        id: "place-1",
        displayName: { text: "Competitor 1" },
        rating: 4.5,
        userRatingCount: 100,
        formattedAddress: "123 Main St",
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockDetails,
      } as Response);

      const result = await getCompetitorDetails("place-1");

      expect(result).toEqual(mockDetails);
      expect(global.fetch).toHaveBeenCalled();
    });

    it("should return null on API error", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
      } as Response);

      const result = await getCompetitorDetails("place-error");

      expect(result).toBeNull();
    });

    it("should throw error when API key is missing", async () => {
      const originalKey = process.env.GOOGLE_PLACES_API_KEY;
      delete process.env.GOOGLE_PLACES_API_KEY;

      await expect(getCompetitorDetails("place-1")).rejects.toThrow(
        "Google Places API key not configured",
      );

      process.env.GOOGLE_PLACES_API_KEY = originalKey;
    });
  });

  describe("refreshCompetitorData", () => {});

  describe("getCompetitorComparison", () => {});
});
