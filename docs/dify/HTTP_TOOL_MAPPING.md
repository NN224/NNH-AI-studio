# HTTP Tool Mapping Guide

## Overview

This document maps AI agent tools to HTTP endpoints for Dify integration. Use this if you want to expose tools as REST APIs that Dify can call directly.

**Current Status**: This mapping is **conceptual** based on the existing codebase architecture. The repository currently uses server actions and internal tool implementations, not exposed HTTP endpoints.

**To Use This**:

1. Create a gateway API endpoint (e.g., `/api/agent/gateway`)
2. Route tool calls to appropriate server actions
3. Configure Dify HTTP tools using the schemas below

---

## Gateway Endpoint Architecture

### Option A: Single Gateway with Tool Router

**Endpoint**: `POST /api/agent/gateway`

**Request Format**:

```json
{
  "tool_name": "get_recent_reviews",
  "parameters": {
    "locationId": "uuid"
  },
  "context": {
    "userId": "uuid",
    "sessionId": "string"
  }
}
```

**Response Format**:

```json
{
  "success": true,
  "tool_name": "get_recent_reviews",
  "result": {
    /* tool-specific output */
  },
  "execution_time_ms": 145,
  "cached": false
}
```

**Authentication**:

```
Authorization: Bearer {{API_KEY}}
X-User-ID: {{USER_ID}}
X-Location-ID: {{LOCATION_ID}}
```

**Implementation Sketch**:

```typescript
// app/api/agent/gateway/route.ts
import { NextRequest, NextResponse } from "next/server";
import { agentTools } from "@/lib/ai/tools";
import { verifyApiKey, getUserFromApiKey } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const apiKey = request.headers.get("Authorization")?.replace("Bearer ", "");

  if (!apiKey) {
    return NextResponse.json({ error: "Missing API key" }, { status: 401 });
  }

  const user = await getUserFromApiKey(apiKey);
  if (!user) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  const { tool_name, parameters } = await request.json();

  // Route to appropriate tool
  const tool = agentTools[tool_name];
  if (!tool) {
    return NextResponse.json({ error: "Tool not found" }, { status: 404 });
  }

  // Verify permissions
  if (
    isWriteTool(tool_name) &&
    !(await verifyWritePermission(user.id, parameters.locationId))
  ) {
    return NextResponse.json({ error: "Permission denied" }, { status: 403 });
  }

  // Execute tool
  const startTime = Date.now();
  try {
    const result = await tool.execute(parameters);

    return NextResponse.json({
      success: true,
      tool_name,
      result,
      execution_time_ms: Date.now() - startTime,
      cached: false,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        tool_name,
      },
      { status: 500 },
    );
  }
}
```

### Option B: Individual Endpoints per Tool

Each tool gets its own endpoint for maximum clarity and specific rate limiting.

**Base URL**: `{{API_BASE_URL}}/api/agent/tools/`

**Examples**:

- `POST /api/agent/tools/get_recent_reviews`
- `POST /api/agent/tools/reply_to_review`
- `POST /api/agent/tools/create_post`

---

## HTTP Tool Definitions for Dify

### 1. get_recent_reviews

**Endpoint**: `POST /api/agent/tools/get_recent_reviews`

**Authentication**:

```
Authorization: Bearer {{API_KEY}}
```

**Request Headers**:

```
Content-Type: application/json
X-Location-ID: {{LOCATION_ID}}
```

**Request Body**:

```json
{
  "locationId": "{{LOCATION_ID}}"
}
```

**Response (200 OK)**:

```json
{
  "success": true,
  "locationId": "a1b2c3d4-...",
  "reviews": [
    {
      "reviewerName": "John Smith",
      "rating": 5,
      "comment": "Amazing service!",
      "reply": "Thank you!",
      "date": "2026-01-20T14:30:00Z",
      "isReplied": true
    }
  ],
  "count": 5
}
```

**Error Response (4xx/5xx)**:

```json
{
  "success": false,
  "error": "invalid_location_id",
  "message": "Location not found or unauthorized"
}
```

**Dify HTTP Tool Config**:

```yaml
name: get_recent_reviews
method: POST
url: {{API_BASE_URL}}/api/agent/tools/get_recent_reviews
headers:
  Authorization: Bearer {{API_KEY}}
  Content-Type: application/json
  X-Location-ID: {{LOCATION_ID}}
body_type: json
body:
  locationId: {{LOCATION_ID}}
response_mapping:
  success: $.success
  reviews: $.reviews
  count: $.count
timeout: 10000
```

---

### 2. get_business_stats

**Endpoint**: `POST /api/agent/tools/get_business_stats`

**Request Body**:

```json
{
  "locationId": "{{LOCATION_ID}}"
}
```

**Response**:

```json
{
  "success": true,
  "totalReviews": 42,
  "averageRating": 4.6
}
```

**Dify HTTP Tool Config**:

```yaml
name: get_business_stats
method: POST
url: {{API_BASE_URL}}/api/agent/tools/get_business_stats
headers:
  Authorization: Bearer {{API_KEY}}
  Content-Type: application/json
body_type: json
body:
  locationId: {{LOCATION_ID}}
response_mapping:
  totalReviews: $.totalReviews
  averageRating: $.averageRating
```

---

### 3. get_activity_summary

**Endpoint**: `POST /api/agent/tools/get_activity_summary`

**Request Body**:

```json
{
  "locationId": "{{LOCATION_ID}}"
}
```

**Response**:

```json
{
  "success": true,
  "locationId": "uuid",
  "summary": {
    "totalReviews": 42,
    "averageRating": 4.6,
    "newReviewsToday": 1,
    "newReviewsThisWeek": 3,
    "pendingReplies": 2,
    "recentPositive": 3,
    "recentNegative": 0
  },
  "insights": ["Your rating improved this week!", "2 reviews need replies"],
  "greeting": "Good morning! Your business is doing well."
}
```

---

### 4. get_urgent_alerts

**Endpoint**: `POST /api/agent/tools/get_urgent_alerts`

**Request Body**:

```json
{
  "locationId": "{{LOCATION_ID}}"
}
```

**Response**:

```json
{
  "success": true,
  "locationId": "uuid",
  "alerts": [
    {
      "type": "negative_review",
      "severity": "high",
      "message": "New 2-star review from John needs reply",
      "reviewId": "review-uuid",
      "reviewerName": "John",
      "rating": 2,
      "hoursAgo": 3
    }
  ],
  "hasUrgentItems": true,
  "message": "1 urgent item needs attention"
}
```

---

### 5. search_reviews_semantically

**Endpoint**: `POST /api/agent/tools/search_reviews_semantically`

**Request Body**:

```json
{
  "query": "waiting time complaints",
  "locationId": "{{LOCATION_ID}}",
  "limit": 10,
  "minSimilarity": 0.5
}
```

**Response**:

```json
{
  "success": true,
  "query": "waiting time complaints",
  "locationId": "uuid",
  "results": [
    {
      "id": "review-uuid",
      "reviewerName": "Alice",
      "starRating": 2,
      "comment": "Had to wait 45 minutes",
      "reviewDate": "2026-01-18T16:20:00Z",
      "similarity": 0.87
    }
  ],
  "count": 1,
  "message": "Found 1 semantically similar review"
}
```

---

### 6. reply_to_review (WRITE - Requires Approval)

**Endpoint**: `POST /api/agent/tools/reply_to_review`

**Request Body**:

```json
{
  "reviewId": "review-uuid",
  "replyText": "Thank you for your feedback...",
  "approval_token": "token-uuid",
  "payload_hash": "sha256-hash"
}
```

**Response (200 OK)**:

```json
{
  "success": true,
  "reviewId": "review-uuid",
  "message": "Reply posted successfully to Google Business Profile"
}
```

**Error Response (403 Forbidden - No Approval)**:

```json
{
  "success": false,
  "error": "approval_required",
  "message": "This operation requires user approval",
  "approval_url": "/approve/token-uuid"
}
```

**Dify HTTP Tool Config**:

```yaml
name: reply_to_review
method: POST
url: {{API_BASE_URL}}/api/agent/tools/reply_to_review
headers:
  Authorization: Bearer {{API_KEY}}
  Content-Type: application/json
body_type: json
body:
  reviewId: {{reviewId}}
  replyText: {{replyText}}
  approval_token: {{approval_token}}
  payload_hash: {{payload_hash}}
requires_approval: true
approval_flow:
  preview_endpoint: /api/agent/tools/preview_reply
  execute_endpoint: /api/agent/tools/reply_to_review
```

---

### 7. create_post (WRITE - Requires Approval)

**Endpoint**: `POST /api/agent/tools/create_post`

**Request Body**:

```json
{
  "locationId": "{{LOCATION_ID}}",
  "topicType": "STANDARD",
  "summary": "Exciting announcement...",
  "callToAction": {
    "actionType": "LEARN_MORE",
    "url": "https://example.com"
  },
  "approval_token": "token-uuid",
  "payload_hash": "sha256-hash"
}
```

**Response**:

```json
{
  "success": true,
  "postId": "post-uuid",
  "message": "Post created and published successfully"
}
```

---

### 8. update_location_info (WRITE - Requires Approval)

**Endpoint**: `POST /api/agent/tools/update_location_info`

**Request Body**:

```json
{
  "locationId": "{{LOCATION_ID}}",
  "description": "New business description...",
  "phone": "+1-555-0123",
  "websiteUrl": "https://example.com",
  "approval_token": "token-uuid",
  "payload_hash": "sha256-hash"
}
```

**Response**:

```json
{
  "success": true,
  "locationId": "uuid",
  "updatedFields": ["description", "phone", "websiteUrl"],
  "message": "Location information updated successfully"
}
```

---

## OpenAPI Specification (Swagger)

For advanced Dify integration, provide an OpenAPI spec:

```yaml
openapi: 3.0.0
info:
  title: NNH AI Studio Agent API
  version: 1.0.0
  description: HTTP API for AI agent tool execution
servers:
  - url: https://{{API_BASE_URL}}/api/agent/tools
    description: Production API

security:
  - BearerAuth: []

paths:
  /get_recent_reviews:
    post:
      summary: Get recent reviews
      operationId: getRecentReviews
      tags:
        - Reviews (READ)
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - locationId
              properties:
                locationId:
                  type: string
                  format: uuid
                  description: UUID of the location
      responses:
        "200":
          description: Successful response
          content:
            application/json:
              schema:
                type: object
                properties:
                  success:
                    type: boolean
                  locationId:
                    type: string
                    format: uuid
                  reviews:
                    type: array
                    items:
                      $ref: "#/components/schemas/Review"
                  count:
                    type: integer
        "401":
          $ref: "#/components/responses/Unauthorized"
        "403":
          $ref: "#/components/responses/Forbidden"
        "500":
          $ref: "#/components/responses/InternalError"

  /reply_to_review:
    post:
      summary: Reply to a review (WRITE - Requires Approval)
      operationId: replyToReview
      tags:
        - Reviews (WRITE)
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - reviewId
                - replyText
                - approval_token
                - payload_hash
              properties:
                reviewId:
                  type: string
                  format: uuid
                replyText:
                  type: string
                  minLength: 1
                  maxLength: 4096
                approval_token:
                  type: string
                  format: uuid
                payload_hash:
                  type: string
                  description: SHA-256 hash of payload for tamper detection
      responses:
        "200":
          description: Reply posted successfully
          content:
            application/json:
              schema:
                type: object
                properties:
                  success:
                    type: boolean
                  reviewId:
                    type: string
                    format: uuid
                  message:
                    type: string
        "403":
          description: Approval required or invalid
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/ApprovalError"

components:
  securitySchemes:
    BearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT

  schemas:
    Review:
      type: object
      properties:
        reviewerName:
          type: string
          nullable: true
        rating:
          type: integer
          minimum: 1
          maximum: 5
          nullable: true
        comment:
          type: string
          nullable: true
        reply:
          type: string
          nullable: true
        date:
          type: string
          format: date-time
          nullable: true
        isReplied:
          type: boolean
          nullable: true

    ApprovalError:
      type: object
      properties:
        success:
          type: boolean
          example: false
        error:
          type: string
          example: approval_required
        message:
          type: string
        approval_url:
          type: string
          format: uri

  responses:
    Unauthorized:
      description: Missing or invalid API key
      content:
        application/json:
          schema:
            type: object
            properties:
              error:
                type: string
                example: unauthorized
              message:
                type: string

    Forbidden:
      description: Permission denied
      content:
        application/json:
          schema:
            type: object
            properties:
              error:
                type: string
                example: forbidden
              message:
                type: string

    InternalError:
      description: Internal server error
      content:
        application/json:
          schema:
            type: object
            properties:
              success:
                type: boolean
                example: false
              error:
                type: string
              message:
                type: string
```

---

## Implementation Roadmap

If you want to expose these HTTP endpoints:

### Phase 1: Gateway Setup (Week 1)

- [ ] Create `/api/agent/gateway` endpoint
- [ ] Implement authentication (API key validation)
- [ ] Add request/response logging
- [ ] Set up error handling

### Phase 2: READ Tools (Week 2)

- [ ] Expose READ_ONLY tools via gateway
- [ ] Test with Dify HTTP tool configuration
- [ ] Add rate limiting
- [ ] Deploy to staging

### Phase 3: WRITE Tools + Approval (Week 3)

- [ ] Implement approval token system
- [ ] Create preview endpoints
- [ ] Add payload hash validation
- [ ] Test approval workflow end-to-end

### Phase 4: Security Hardening (Week 4)

- [ ] Add IP whitelisting (optional)
- [ ] Implement request signing
- [ ] Set up monitoring and alerts
- [ ] Conduct security audit

### Phase 5: Documentation & Deployment (Week 5)

- [ ] Generate OpenAPI spec
- [ ] Write API documentation
- [ ] Create Postman/Insomnia collection
- [ ] Deploy to production
- [ ] Monitor usage

---

## Alternative: Use Existing Server Actions Directly

Instead of creating new HTTP endpoints, you can expose existing server actions:

```typescript
// app/api/agent/actions/route.ts
import { replyToReviewAction } from "@/app/actions/reviews";
import { createPostAction } from "@/app/actions/posts";

export async function POST(request: NextRequest) {
  const { action, input } = await request.json();

  // Map action name to server action
  const actionMap = {
    reply_to_review: replyToReviewAction,
    create_post: createPostAction,
    // ... more actions
  };

  const serverAction = actionMap[action];
  if (!serverAction) {
    return NextResponse.json({ error: "Action not found" }, { status: 404 });
  }

  // Execute server action (these already have auth/validation)
  const result = await serverAction(input);

  return NextResponse.json(result);
}
```

This approach:

- ✅ Reuses existing auth/validation logic
- ✅ No code duplication
- ✅ Faster implementation
- ⚠️ Less control over API shape
- ⚠️ Harder to version independently

---

## Security Considerations for HTTP Endpoints

If exposing HTTP APIs:

1. **Authentication**:
   - Use API keys, not session cookies
   - Rotate keys regularly (90 days)
   - Support key revocation

2. **Rate Limiting**:
   - Per API key (global limit)
   - Per location (prevent abuse)
   - Per endpoint (different limits for READ vs WRITE)

3. **CORS**:
   - Restrict to Dify's domains if possible
   - Don't use `*` wildcard in production

4. **Request Validation**:
   - Validate all inputs server-side
   - Sanitize before database operations
   - Reject malformed requests early

5. **Logging**:
   - Log all API calls (without sensitive data)
   - Track API key usage
   - Alert on suspicious patterns

6. **HTTPS Only**:
   - Enforce HTTPS for all requests
   - Use TLS 1.3+
   - Implement HSTS headers

---

## Testing HTTP Tools in Dify

Once endpoints are deployed:

1. **Add HTTP Tool in Dify**:
   - Go to Tools → Add HTTP Tool
   - Name: `get_recent_reviews`
   - Method: POST
   - URL: Your endpoint
   - Auth: Bearer token
   - Request schema: Copy from this doc

2. **Test in Debug Mode**:

   ```
   User: "Show me my recent reviews"
   Expected: Dify calls your HTTP endpoint, displays results
   ```

3. **Verify Response**:
   - Check Dify's tool call logs
   - Verify data is formatted correctly
   - Ensure errors are handled gracefully

4. **Test Approval Workflow**:
   ```
   User: "Reply to review xyz"
   Agent: [Shows preview, requests approval]
   User: "yes"
   Expected: Calls reply_to_review with approval_token
   ```

---

## Conclusion

This mapping is a **blueprint** for exposing the AI system as HTTP APIs. The current repository uses internal tools and server actions. To use this:

1. Decide if HTTP exposure is necessary (vs. running agent internally)
2. Implement gateway endpoint or individual tool endpoints
3. Add approval token system for WRITE operations
4. Configure Dify HTTP tools using schemas from this doc
5. Test thoroughly before production deployment

**Recommended Approach**: Start with Option A (single gateway) for simplicity, then migrate to Option B (individual endpoints) if you need more granular control.
