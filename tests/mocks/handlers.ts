import { http, HttpResponse } from "msw";

/**
 * MSW Handlers for API Mocking
 * Use with MSW in integration tests (Playwright/Vitest)
 *
 * For Jest unit tests, use the mocks in tests/setup.ts instead
 */
export const handlers = [
  // ===== Supabase Auth Mocks =====
  http.post("*/auth/v1/token*", () => {
    return HttpResponse.json({
      access_token: "mock-access-token-12345",
      token_type: "bearer",
      expires_in: 3600,
      refresh_token: "mock-refresh-token",
      user: {
        id: "test-user-uuid",
        email: "test@nnh.ae",
        email_confirmed_at: new Date().toISOString(),
        phone: "",
        confirmed_at: new Date().toISOString(),
        last_sign_in_at: new Date().toISOString(),
        app_metadata: { provider: "email" },
        user_metadata: { name: "Test User" },
        identities: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    });
  }),

  http.get("*/auth/v1/user*", () => {
    return HttpResponse.json({
      id: "test-user-uuid",
      email: "test@nnh.ae",
      email_confirmed_at: new Date().toISOString(),
      user_metadata: { name: "Test User" },
    });
  }),

  http.post("*/auth/v1/logout*", () => {
    return HttpResponse.json({}, { status: 204 });
  }),

  // ===== Supabase Database Mocks =====
  http.get("*/rest/v1/business_profiles*", () => {
    return HttpResponse.json([
      {
        id: "business-123",
        user_id: "test-user-uuid",
        business_name: "Test Business",
        location: "Dubai, UAE",
        industry: "Restaurant",
        google_location_id: "loc-456",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]);
  }),

  http.post("*/rest/v1/business_profiles*", async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    return HttpResponse.json(
      {
        id: "business-new-123",
        ...body,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { status: 201 },
    );
  }),

  http.get("*/rest/v1/reviews*", () => {
    return HttpResponse.json([
      {
        id: "review-1",
        business_id: "business-123",
        google_review_id: "g-review-1",
        reviewer_name: "John Doe",
        rating: 5,
        text: "Excellent service and great food!",
        review_date: new Date().toISOString(),
        reply_text: null,
        created_at: new Date().toISOString(),
      },
      {
        id: "review-2",
        business_id: "business-123",
        google_review_id: "g-review-2",
        reviewer_name: "Jane Smith",
        rating: 4,
        text: "Good experience overall.",
        review_date: new Date().toISOString(),
        reply_text: "Thank you for your feedback!",
        created_at: new Date().toISOString(),
      },
    ]);
  }),

  http.get("*/rest/v1/posts*", () => {
    return HttpResponse.json([
      {
        id: "post-1",
        business_id: "business-123",
        content: "Check out our new menu!",
        media_urls: [],
        status: "published",
        published_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      },
    ]);
  }),

  // ===== Google Business Profile API Mocks =====
  http.get(
    "https://mybusinessbusinessinformation.googleapis.com/v1/accounts/*/locations*",
    () => {
      return HttpResponse.json({
        locations: [
          {
            name: "accounts/test-account/locations/loc-456",
            locationName: "Test Business Location",
            primaryPhone: "+971501234567",
            address: {
              addressLines: ["Sheikh Zayed Road"],
              locality: "Dubai",
              administrativeArea: "Dubai",
              postalCode: "00000",
              regionCode: "AE",
            },
            primaryCategory: {
              displayName: "Restaurant",
              categoryId: "gcid:restaurant",
            },
          },
        ],
      });
    },
  ),

  http.get(
    "https://mybusiness.googleapis.com/v4/accounts/*/locations/*/reviews*",
    () => {
      return HttpResponse.json({
        reviews: [
          {
            reviewId: "g-review-1",
            reviewer: {
              profilePhotoUrl: "https://example.com/photo.jpg",
              displayName: "John Doe",
            },
            starRating: "FIVE",
            comment: "Excellent service and great food!",
            createTime: new Date().toISOString(),
            updateTime: new Date().toISOString(),
          },
        ],
        nextPageToken: null,
      });
    },
  ),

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

  // ===== AI API Mocks =====
  http.post("https://api.openai.com/v1/chat/completions", () => {
    return HttpResponse.json({
      id: "chatcmpl-mock",
      object: "chat.completion",
      created: Date.now(),
      model: "gpt-4",
      choices: [
        {
          index: 0,
          message: {
            role: "assistant",
            content:
              "Thank you for your wonderful review! We truly appreciate your support and look forward to serving you again soon.",
          },
          finish_reason: "stop",
        },
      ],
      usage: {
        prompt_tokens: 50,
        completion_tokens: 30,
        total_tokens: 80,
      },
    });
  }),

  http.post("https://api.anthropic.com/v1/messages", () => {
    return HttpResponse.json({
      id: "msg-mock",
      type: "message",
      role: "assistant",
      content: [
        {
          type: "text",
          text: "Thank you for your feedback! We appreciate your business and hope to see you again.",
        },
      ],
      model: "claude-3-sonnet-20240229",
      stop_reason: "end_turn",
      usage: {
        input_tokens: 45,
        output_tokens: 25,
      },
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

  // ===== Inngest Mocks =====
  http.post("*/api/inngest*", () => {
    return HttpResponse.json({
      status: "ok",
      eventIds: ["evt-mock-123"],
    });
  }),

  // Error scenarios for testing
  http.get("*/rest/v1/error-test*", () => {
    return HttpResponse.json(
      { error: "Database connection failed", code: "CONNECTION_ERROR" },
      { status: 500 },
    );
  }),
];

// Additional handlers for specific test scenarios
export const errorHandlers = [
  http.post("*/auth/v1/token*", () => {
    return HttpResponse.json(
      { error: "Invalid credentials", code: "INVALID_GRANT" },
      { status: 401 },
    );
  }),

  http.post("https://api.openai.com/v1/chat/completions", () => {
    return HttpResponse.json(
      { error: { message: "Rate limit exceeded", type: "rate_limit_error" } },
      { status: 429 },
    );
  }),
];
