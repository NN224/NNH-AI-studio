# API Routes Reference

> **Location:** `app/api/`
> **Purpose:** Webhooks, external callbacks, and special endpoints
> _Last updated: March 2026_

---

## Overview

API routes are used for:
- External webhooks (Stripe, Google, DataForSEO)
- Public endpoints (widget chat)
- Internal services (Inngest, health checks)
- OAuth callbacks

**Note:** Most mutations use Server Actions, not API routes.

---

## Quick Reference

| Route | Method | Purpose | Auth |
|-------|--------|---------|------|
| `/api/health` | GET | Health check | Public |
| `/api/status` | GET | System status | Public |
| `/api/chat` | POST | Owner chat | Session |
| `/api/chat/public` | POST | Widget chat | API Key |
| `/api/reviews` | GET | Paginated reviews | Session |
| `/api/locations/[id]/reviews` | GET | Location reviews | Session |
| `/api/locations/[id]/media` | GET | Location media | Session |
| `/api/locations/[id]` | GET | Location details | Session |
| `/api/notifications` | GET | User notifications | Session |
| `/api/notifications/[id]/read` | POST | Mark as read | Session |
| `/api/semantic-search` | POST | Semantic search | Session |
| `/api/google/categories` | GET | Category lookup | Session |
| `/api/places/autocomplete` | GET | Places autocomplete | Session |
| `/api/admin/revenue/by-period` | GET | Revenue metrics | Admin |
| `/api/inngest` | POST | Inngest events | Inngest |
| `/api/webhooks/stripe` | POST | Stripe webhooks | Stripe |
| `/api/webhooks/dataforseo` | POST | DataForSEO callbacks | DataForSEO |
| `/api/internal/sync-google-categories` | POST | Sync categories | Internal |

---

## Health & Status

### GET /api/health

Basic health check for monitoring.

```typescript
// Response
{
  "status": "ok",
  "timestamp": "2026-03-01T12:00:00Z"
}
```

### GET /api/status

Detailed system status.

```typescript
// Response
{
  "database": "connected",
  "inngest": "connected",
  "google": "connected",
  "stripe": "connected"
}
```

---

## Chat Endpoints

### POST /api/chat

Owner chat with AI agent (authenticated).

```typescript
// Request
{
  "message": "What are my recent reviews?",
  "locationId": "uuid",
  "chatId": "uuid" // optional, creates new if missing
}

// Response (streaming)
// Server-sent events with AI response
```

### POST /api/chat/public

Public widget chat (API key auth).

```typescript
// Headers
X-Widget-Key: "widget_key_xxx"

// Request
{
  "message": "What are your hours?",
  "sessionId": "visitor_session_id"
}

// Response (streaming)
// Server-sent events with AI response
```

---

## Reviews Endpoints

### GET /api/reviews

Paginated reviews with filters.

```typescript
// Query params
?page=1
&limit=20
&status=unreplied
&rating=1,2,3
&search=keyword
&locationId=uuid

// Response
{
  "reviews": [...],
  "total": 150,
  "page": 1,
  "pages": 8
}
```

### GET /api/locations/[id]/reviews

Reviews for specific location.

```typescript
// Query params
?page=1
&limit=20
&status=all

// Response
{
  "reviews": [...],
  "total": 50,
  "hasMore": true
}
```

---

## Location Endpoints

### GET /api/locations/[id]

Location details.

```typescript
// Response
{
  "id": "uuid",
  "name": "Business Name",
  "address": "...",
  "phone": "...",
  "website": "...",
  "averageRating": 4.5,
  "totalReviews": 150
}
```

### GET /api/locations/[id]/media

Location media with pagination.

```typescript
// Query params
?page=1
&limit=20
&category=ADDITIONAL

// Response
{
  "media": [...],
  "total": 30,
  "hasMore": true
}
```

---

## Notifications

### GET /api/notifications

User notifications.

```typescript
// Query params
?unreadOnly=true
&limit=20

// Response
{
  "notifications": [...],
  "unreadCount": 5
}
```

### POST /api/notifications/[id]/read

Mark notification as read.

```typescript
// Response
{ "success": true }
```

---

## Search & Categories

### POST /api/semantic-search

Semantic search across reviews.

```typescript
// Request
{
  "query": "customers complaining about wait time",
  "locationId": "uuid",
  "limit": 10
}

// Response
{
  "results": [
    {
      "reviewId": "uuid",
      "score": 0.92,
      "snippet": "..."
    }
  ]
}
```

### GET /api/google/categories

Google Business categories.

```typescript
// Query params
?search=restaurant
&locale=en

// Response
{
  "categories": [
    { "id": "gcid:restaurant", "name": "Restaurant" },
    { "id": "gcid:fast_food", "name": "Fast Food Restaurant" }
  ]
}
```

### GET /api/places/autocomplete

Google Places autocomplete.

```typescript
// Query params
?input=coffee+shop+dubai
&types=establishment

// Response
{
  "predictions": [
    {
      "placeId": "ChIJ...",
      "description": "Coffee Shop, Dubai"
    }
  ]
}
```

---

## Admin Endpoints

### GET /api/admin/revenue/by-period

Revenue metrics (admin only).

```typescript
// Query params
?period=month
&startDate=2026-01-01
&endDate=2026-03-01

// Response
{
  "periods": [
    { "period": "2026-01", "mrr": 15000, "newSubs": 50, "churn": 5 },
    { "period": "2026-02", "mrr": 16500, "newSubs": 60, "churn": 3 }
  ]
}
```

---

## Webhooks

### POST /api/webhooks/stripe

Stripe payment webhooks.

**Events handled:**
- `checkout.session.completed` → Create subscription
- `invoice.paid` → Confirm payment
- `invoice.payment_failed` → Mark past_due
- `customer.subscription.deleted` → Cancel subscription

```typescript
// Verification
const sig = headers["stripe-signature"];
const event = stripe.webhooks.constructEvent(body, sig, secret);
```

### POST /api/webhooks/dataforseo

DataForSEO rank tracking callbacks.

**Events handled:**
- `task.completed` → Process ranking results

```typescript
// Verification
const apiKey = headers["x-dataforseo-key"];
```

---

## Internal Endpoints

### POST /api/inngest

Inngest event handler.

```typescript
// Automatically handled by Inngest SDK
import { serve } from "inngest/next";
import { inngest, functions } from "@/lib/inngest";

export const { GET, POST } = serve({ client: inngest, functions });
```

### POST /api/internal/sync-google-categories

Sync Google categories to database.

```typescript
// Headers
Authorization: Bearer INTERNAL_API_KEY

// Response
{ "synced": 500, "updated": 10 }
```

---

## Authentication

| Method | Used For |
|--------|----------|
| **Session Cookie** | User-facing endpoints |
| **API Key Header** | Public widget |
| **Stripe Signature** | Stripe webhooks |
| **Inngest Signature** | Inngest events |
| **Internal Key** | Internal services |

```typescript
// Session check
const user = await getAuthUser();
if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

// API key check
const key = headers.get("x-api-key");
if (key !== process.env.INTERNAL_API_KEY) {
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}
```

---

## Error Responses

```typescript
// Standard error format
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "requestId": "uuid"
}

// HTTP status codes
// 400 - Bad Request (validation)
// 401 - Unauthorized (no auth)
// 403 - Forbidden (no permission)
// 404 - Not Found
// 429 - Rate Limited
// 500 - Internal Error
```

---

_See [ACTIONS.md](./ACTIONS.md) for Server Actions (preferred for mutations)._
