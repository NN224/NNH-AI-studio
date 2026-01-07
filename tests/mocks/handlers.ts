import { http, HttpResponse } from "msw";

/**
 * MSW Handlers for API Mocking
 * Use with MSW in integration tests (Playwright/Vitest)
 * 
 * For Jest unit tests, use the mocks in tests/setup.ts instead
 */
export const handlers = [
  // محاكاة Supabase Auth
  http.post("*/auth/v1/token*", () => {
    return HttpResponse.json({
      access_token: "mock-token",
      user: { id: "test-user", email: "test@nnh.ae" },
    });
  }),

  // محاكاة Supabase Database - Business Profiles
  http.get("*/rest/v1/business_profiles*", () => {
    return HttpResponse.json([
      {
        id: "1",
        name: "Test Business",
        created_at: new Date().toISOString(),
      },
    ]);
  }),

  // محاكاة Supabase Database - Locations
  http.get("*/rest/v1/locations*", () => {
    return HttpResponse.json([
      {
        id: "loc-1",
        profile_id: "1",
        name: "Test Location",
        address: "123 Test St",
      },
    ]);
  }),

  // محاكاة Supabase Database - Reviews
  http.get("*/rest/v1/reviews*", () => {
    return HttpResponse.json([
      {
        id: "review-1",
        location_id: "loc-1",
        rating: 5,
        comment: "Great service!",
        reviewer_name: "Test User",
      },
    ]);
  }),

  // محاكاة Google Places API
  http.get("*/maps/api/place/autocomplete/*", () => {
    return HttpResponse.json({
      predictions: [
        {
          place_id: "test-place-id",
          description: "Test Place, Test City",
        },
      ],
      status: "OK",
    });
  }),

  // محاكاة Gemini AI API
  http.post("*/v1beta/models/gemini*", () => {
    return HttpResponse.json({
      candidates: [
        {
          content: {
            parts: [{ text: "Mock AI response" }],
          },
        },
      ],
    });
  }),
];
