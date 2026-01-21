# AI Agent Tools Contract

## Tool Classification

All tools are classified as either **READ_ONLY** (safe to auto-execute) or **WRITE** (requires approval).

```
READ_ONLY: 20 tools  ✅ Safe to auto-execute
WRITE: 4 tools        ⚠️ Require explicit approval
```

---

## Domain: Reviews & Feedback

### get_recent_reviews

**Purpose**: Fetch the 5 most recent customer reviews for a location

**Classification**: READ_ONLY  
**Requires Approval**: No

**Input Schema**:

```json
{
  "locationId": "string (uuid, required)",
  "description": "The UUID of the location to fetch reviews for"
}
```

**Output Schema**:

```json
{
  "success": true,
  "locationId": "uuid",
  "reviews": [
    {
      "reviewerName": "string | null",
      "rating": "number (1-5) | null",
      "comment": "string | null",
      "reply": "string | null",
      "date": "ISO8601 datetime | null",
      "isReplied": "boolean | null"
    }
  ],
  "count": "number"
}
```

**Error Cases**:

- Invalid locationId format → validation error
- Location not found → empty reviews array
- Database connection failure → { success: false, message: "..." }

**Example Request**:

```json
{
  "locationId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
}
```

**Example Response**:

```json
{
  "success": true,
  "locationId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "reviews": [
    {
      "reviewerName": "John Smith",
      "rating": 5,
      "comment": "Amazing service! Highly recommend.",
      "reply": "Thank you so much, John!",
      "date": "2026-01-20T14:30:00Z",
      "isReplied": true
    },
    {
      "reviewerName": "Sarah Johnson",
      "rating": 4,
      "comment": "Great experience overall.",
      "reply": null,
      "date": "2026-01-19T10:15:00Z",
      "isReplied": false
    }
  ],
  "count": 2
}
```

---

### get_review_by_id

**Purpose**: Get full details of a specific review including analysis and priority

**Classification**: READ_ONLY  
**Requires Approval**: No

**Input Schema**:

```json
{
  "reviewId": "string (uuid, required)"
}
```

**Output Schema**:

```json
{
  "success": true,
  "review": {
    "id": "uuid",
    "reviewerName": "string",
    "reviewerPhotoUrl": "string | null",
    "starRating": "number (1-5)",
    "comment": "string",
    "reply": "string | null",
    "isReplied": "boolean",
    "reviewDate": "ISO8601",
    "priority": "string (high|medium|low)",
    "sentimentAnalysis": "object | null",
    "issueCategories": "array<string> | null",
    "analyzedAt": "ISO8601 | null",
    "location": {
      "id": "uuid",
      "name": "string"
    }
  }
}
```

**Error Cases**:

- Review not found → { success: false, message: "Review not found" }
- Missing reviewId → validation error

---

### search_reviews_semantically

**Purpose**: Semantic search across reviews to find patterns or specific topics

**Classification**: READ_ONLY  
**Requires Approval**: No

**Input Schema**:

```json
{
  "query": "string (min: 3, max: 500, required)",
  "locationId": "string (uuid, required)",
  "limit": "number (1-20, default: 10, optional)",
  "minSimilarity": "number (0-1, default: 0.5, optional)"
}
```

**Output Schema**:

```json
{
  "success": true,
  "query": "string",
  "locationId": "uuid",
  "results": [
    {
      "id": "uuid",
      "reviewerName": "string",
      "starRating": "number (1-5)",
      "comment": "string",
      "reviewDate": "ISO8601",
      "similarity": "number (0-1)"
    }
  ],
  "count": "number",
  "message": "string"
}
```

**Example Request**:

```json
{
  "query": "complaints about waiting time",
  "locationId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "limit": 5,
  "minSimilarity": 0.6
}
```

**Example Response**:

```json
{
  "success": true,
  "query": "complaints about waiting time",
  "locationId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "results": [
    {
      "id": "rev-uuid-1",
      "reviewerName": "Alice Brown",
      "starRating": 2,
      "comment": "Had to wait 45 minutes, very frustrating",
      "reviewDate": "2026-01-18T16:20:00Z",
      "similarity": 0.87
    }
  ],
  "count": 1,
  "message": "Found 1 semantically similar review"
}
```

---

### analyze_review_patterns

**Purpose**: Detect recurring themes, common complaints, and praise patterns

**Classification**: READ_ONLY  
**Requires Approval**: No

**Input Schema**:

```json
{
  "locationId": "string (uuid, required)",
  "limit": "number (5-50, default: 20, optional)"
}
```

**Output Schema**:

```json
{
  "success": true,
  "locationId": "uuid",
  "patterns": {
    "commonPraise": ["array", "of", "strings"],
    "commonComplaints": ["array", "of", "strings"],
    "keywords": ["array", "of", "strings"],
    "sentimentBreakdown": {
      "positive": "number",
      "neutral": "number",
      "negative": "number"
    }
  },
  "summary": "string"
}
```

---

### reply_to_review ⚠️

**Purpose**: Post a reply to a Google Business Profile review

**Classification**: WRITE  
**Requires Approval**: YES (user must explicitly confirm)

**Input Schema**:

```json
{
  "reviewId": "string (uuid, required)",
  "replyText": "string (min: 1, max: 4096, required)"
}
```

**Output Schema**:

```json
{
  "success": true,
  "reviewId": "uuid",
  "message": "Reply posted successfully"
}
```

**Error Cases**:

- Review not found → 404 error
- Already replied → "Review already has a reply"
- Google API rate limit → "Rate limit exceeded, try again in X minutes"
- Authentication failure → "Google account not connected"
- Reply too long (>4096 chars) → validation error

**Example Request**:

```json
{
  "reviewId": "rev-a1b2c3d4",
  "replyText": "Thank you for your feedback! We're sorry to hear about the wait time. We're working on improving our scheduling system. We'd love to make it right - please contact us at..."
}
```

**Example Response**:

```json
{
  "success": true,
  "reviewId": "rev-a1b2c3d4",
  "message": "Reply posted successfully to Google Business Profile"
}
```

**Approval Workflow**:

1. Agent calls `get_review_by_id` to fetch context
2. Agent generates suggested reply
3. Agent shows preview: "Preview Reply: [text]"
4. Agent waits for user confirmation
5. User says "yes" / "confirm" / "approve"
6. Agent calls `reply_to_review`

---

## Domain: Business Stats & Insights

### get_business_stats

**Purpose**: Get overall rating and review statistics for a location

**Classification**: READ_ONLY  
**Requires Approval**: No

**Input Schema**:

```json
{
  "locationId": "string (uuid, required)"
}
```

**Output Schema**:

```json
{
  "success": true,
  "totalReviews": "number",
  "averageRating": "number (0-5, rounded to 1 decimal)"
}
```

---

### get_location_health

**Purpose**: Comprehensive health check including unreplied reviews, rating trends, urgent issues

**Classification**: READ_ONLY  
**Requires Approval**: No

**Input Schema**:

```json
{
  "locationId": "string (uuid, required)"
}
```

**Output Schema**:

```json
{
  "success": true,
  "locationId": "uuid",
  "health": {
    "totalReviews": "number",
    "averageRating": "number (0-5)",
    "unrepliedCount": "number",
    "recentReviews": "number (last 7 days)",
    "negativeUnreplied": "number (1-2 stars without reply)",
    "positiveReviews": "number (4-5 stars this month)",
    "ratingTrend": "enum: improving | declining | stable"
  },
  "urgentIssues": [
    {
      "type": "string",
      "message": "string",
      "severity": "enum: high | medium | low"
    }
  ],
  "message": "string (summary)"
}
```

---

### get_activity_summary

**Purpose**: Daily briefing with review stats, new activity, pending actions

**Classification**: READ_ONLY  
**Requires Approval**: No

**Input Schema**:

```json
{
  "locationId": "string (uuid, required)"
}
```

**Output Schema**:

```json
{
  "success": true,
  "locationId": "uuid",
  "summary": {
    "totalReviews": "number",
    "averageRating": "number",
    "newReviewsToday": "number",
    "newReviewsThisWeek": "number",
    "pendingReplies": "number",
    "recentPositive": "number (4-5 stars this week)",
    "recentNegative": "number (1-2 stars this week)"
  },
  "insights": ["array", "of", "insight", "strings"],
  "greeting": "string (personalized greeting)"
}
```

---

### get_urgent_alerts

**Purpose**: Get urgent items needing immediate attention (negative reviews, trending issues)

**Classification**: READ_ONLY  
**Requires Approval**: No

**Input Schema**:

```json
{
  "locationId": "string (uuid, required)"
}
```

**Output Schema**:

```json
{
  "success": true,
  "locationId": "uuid",
  "alerts": [
    {
      "type": "enum: negative_review | trending_issue | no_reply_24h",
      "severity": "enum: high | medium",
      "message": "string",
      "reviewId": "uuid | null",
      "reviewerName": "string | null",
      "rating": "number | null",
      "hoursAgo": "number | null"
    }
  ],
  "hasUrgentItems": "boolean",
  "message": "string"
}
```

---

### get_pending_actions

**Purpose**: Prioritized list of reviews needing replies

**Classification**: READ_ONLY  
**Requires Approval**: No

**Input Schema**:

```json
{
  "locationId": "string (uuid, required)"
}
```

**Output Schema**:

```json
{
  "success": true,
  "locationId": "uuid",
  "actions": [
    {
      "type": "enum: needs_reply | low_rating_unreplied",
      "reviewId": "uuid",
      "reviewerName": "string",
      "rating": "number (1-5)",
      "comment": "string",
      "daysSinceReview": "number",
      "priority": "enum: high | medium | low"
    }
  ],
  "totalPending": "number",
  "message": "string"
}
```

---

### get_business_insights

**Purpose**: AI-generated insights including strengths, weaknesses, trends, recommendations

**Classification**: READ_ONLY  
**Requires Approval**: No

**Input Schema**:

```json
{
  "locationId": "string (uuid, required)"
}
```

**Output Schema**:

```json
{
  "success": true,
  "message": "string",
  "insights": {
    "strengths": ["array", "of", "strength", "strings"],
    "weaknesses": ["array", "of", "weakness", "strings"],
    "trends": ["array", "of", "trend", "strings"],
    "recommendations": ["array", "of", "recommendation", "strings"],
    "sentiment": {
      "positive": "number",
      "neutral": "number",
      "negative": "number"
    },
    "anomalies": [
      {
        "type": "string",
        "severity": "string",
        "date": "ISO8601"
      }
    ],
    "topIssues": [
      {
        "category": "string",
        "count": "number",
        "avgRating": "number"
      }
    ],
    "hasProblems": "boolean",
    "summary": "string"
  }
}
```

---

## Domain: Posts & Content

### create_post ⚠️

**Purpose**: Create and publish a Google Business Profile post (announcement, offer, event)

**Classification**: WRITE  
**Requires Approval**: YES

**Input Schema**:

```json
{
  "locationId": "string (uuid, required)",
  "topicType": "enum: STANDARD | EVENT | OFFER | ALERT (required)",
  "summary": "string (max 1500 chars, required)",
  "callToAction": {
    "actionType": "enum: NONE | BOOK | ORDER | BUY | LEARN_MORE | SIGN_UP | CALL | GET_OFFER | SHOP (optional)",
    "url": "string (url, optional)"
  },
  "media": {
    "mediaFormat": "enum: PHOTO | VIDEO (optional)",
    "sourceUrl": "string (url, optional)"
  },
  "event": {
    "title": "string (max 58 chars, required for EVENT)",
    "schedule": {
      "startDate": "ISO8601 (required for EVENT)",
      "startTime": "HH:MM (optional)",
      "endDate": "ISO8601 (required for EVENT)",
      "endTime": "HH:MM (optional)"
    }
  },
  "offer": {
    "couponCode": "string (optional)",
    "redeemOnlineUrl": "string (url, optional)",
    "termsConditions": "string (optional)"
  }
}
```

**Output Schema**:

```json
{
  "success": true,
  "postId": "uuid",
  "message": "Post created and published successfully"
}
```

**Error Cases**:

- Invalid topicType → validation error
- EVENT without required event fields → "Event posts require title and schedule"
- Media URL not accessible → "Media URL is invalid or unreachable"
- Google API error → "Failed to publish post to Google"

**Approval Workflow**:

1. Agent generates post content based on user request
2. Agent shows preview with all fields
3. Agent asks for confirmation
4. User approves
5. Agent calls `create_post`

---

## Domain: Profile Management

### update_location_info ⚠️

**Purpose**: Update business profile fields (description, hours, website, categories, phone)

**Classification**: WRITE  
**Requires Approval**: YES

**Input Schema**:

```json
{
  "locationId": "string (uuid, required)",
  "description": "string (max 750 chars, optional)",
  "phone": "string (optional)",
  "websiteUrl": "string (url, optional)",
  "primaryCategory": "string (optional)",
  "additionalCategories": "array<string> (optional)",
  "regularHours": {
    "periods": [
      {
        "openDay": "enum: MONDAY | TUESDAY | WEDNESDAY | THURSDAY | FRIDAY | SATURDAY | SUNDAY",
        "openTime": "string (HH:MM format, 24-hour)",
        "closeDay": "enum: MONDAY | TUESDAY | ... | SUNDAY",
        "closeTime": "string (HH:MM format, 24-hour)"
      }
    ]
  }
}
```

**Validation Rules**:

- At least one field (besides locationId) must be provided
- Description max 750 characters
- WebsiteUrl must be valid URL format
- RegularHours periods: min 1, max 14 periods
- Time format: HH:MM (24-hour, e.g., "09:00", "17:30")

**Output Schema**:

```json
{
  "success": true,
  "locationId": "uuid",
  "updatedFields": ["array", "of", "field", "names"],
  "message": "Location information updated successfully"
}
```

**Error Cases**:

- Description too long → "Description must be 750 characters or less"
- Invalid URL → "Website URL must be a valid URL"
- Invalid hours format → "Time must be in HH:MM format"
- No fields provided → "At least one field must be provided for update"

**Approval Workflow**:

1. Agent confirms which fields user wants to update
2. Agent shows preview of changes
3. Agent highlights what will be publicly visible
4. Agent asks for confirmation
5. User approves
6. Agent calls `update_location_info`

---

### update_profile_field ⚠️

**Purpose**: Update a single profile field (granular, safer alternative to update_location_info)

**Classification**: WRITE  
**Requires Approval**: YES (but can be relaxed for minor fields)

**Input Schema**:

```json
{
  "locationId": "string (uuid, required)",
  "field": "enum: description | phone | websiteUrl | primaryCategory | additionalCategories | socialProfiles (required)",
  "value": "string | array<string> | object (depends on field, required)"
}
```

**Output Schema**:

```json
{
  "success": true,
  "locationId": "uuid",
  "field": "string",
  "message": "Field updated successfully"
}
```

---

## Domain: Knowledge Base

### search_knowledge_base

**Purpose**: Semantic search across FAQ, policies, business rules, hours, services

**Classification**: READ_ONLY  
**Requires Approval**: No

**Input Schema**:

```json
{
  "query": "string (min 3, max 500, required)",
  "locationId": "string (uuid, required)",
  "limit": "number (1-10, default: 5, optional)"
}
```

**Output Schema**:

```json
{
  "success": true,
  "query": "string",
  "results": [
    {
      "question": "string",
      "answer": "string",
      "category": "string | null",
      "similarity": "number (0-1)"
    }
  ],
  "count": "number",
  "message": "string"
}
```

---

## Tool Usage Decision Tree

```
USER REQUEST
    │
    ├─ "Show me reviews" → get_recent_reviews (auto-execute)
    ├─ "How's my business?" → get_activity_summary (auto-execute)
    ├─ "What should I fix?" → get_business_insights (auto-execute)
    ├─ "What are people complaining about?" → analyze_review_patterns (auto-execute)
    │
    ├─ "Reply to review X"
    │       ↓
    │   get_review_by_id (auto-execute)
    │       ↓
    │   Generate reply draft
    │       ↓
    │   Show preview + ask for approval
    │       ↓
    │   User says "yes"
    │       ↓
    │   reply_to_review (execute after approval)
    │
    ├─ "Create a post about X"
    │       ↓
    │   Generate post content
    │       ↓
    │   Show preview + ask for approval
    │       ↓
    │   User says "confirm"
    │       ↓
    │   create_post (execute after approval)
    │
    └─ "Update business description"
            ↓
        Ask user for new description
            ↓
        Show preview of change
            ↓
        User says "approve"
            ↓
        update_location_info (execute after approval)
```

---

## Error Handling Matrix

| Error Type         | Tool Behavior                                   | Agent Response                                                                         |
| ------------------ | ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| Invalid UUID       | Return validation error                         | "I need a valid location/review ID. Let me show you available options."                |
| Not found          | Return { success: false, message: "Not found" } | "I couldn't find that [item]. Would you like me to show you a list?"                   |
| Permission denied  | Return 403 error                                | "I don't have permission to access that. Please check your Google account connection." |
| Rate limit         | Return 429 error                                | "Google's rate limit reached. Let's try again in a few minutes."                       |
| Network timeout    | Return timeout error                            | "The request timed out. Would you like me to try again?"                               |
| Validation failure | Return detailed validation errors               | "The [field] needs to be [requirement]. Please provide a valid value."                 |

---

## Rate Limiting & Quotas

| Tool                 | Rate Limit                    | Notes                                |
| -------------------- | ----------------------------- | ------------------------------------ |
| All READ tools       | 30 requests/min per location  | Generous for real-time queries       |
| reply_to_review      | 10 requests/hour per location | Prevents spam                        |
| create_post          | 5 requests/hour per location  | Aligned with Google's posting limits |
| update_location_info | 3 requests/hour per location  | Prevents accidental over-editing     |

**Quota Exceeded Response**:

```json
{
  "success": false,
  "error": "rate_limit_exceeded",
  "message": "Rate limit reached. Try again in X minutes.",
  "retryAfter": "number (seconds)"
}
```

---

## Authentication & Authorization

All tools require:

1. **API Key**: Bearer token in `Authorization` header
2. **Location Ownership**: Verified through user → google_account → location chain
3. **Active Subscription**: Some tools require paid plan (checked via billing gate)

**Auth Failure Response**:

```json
{
  "success": false,
  "error": "unauthorized",
  "message": "Authentication failed or location not found"
}
```

---

## Deprecation Policy

If a tool is deprecated:

1. Mark as `@deprecated` in schema
2. Return warning in response: `{ "warning": "This tool will be removed in v2. Use [new_tool] instead." }`
3. Provide migration guide
4. Remove after 90-day grace period

---

## Tool Summary Table

| Tool Name                   | Domain    | Type  | Approval? | Use Case                  |
| --------------------------- | --------- | ----- | --------- | ------------------------- |
| get_recent_reviews          | Reviews   | READ  | No        | Fetch latest reviews      |
| get_review_by_id            | Reviews   | READ  | No        | Get single review details |
| search_reviews_semantically | Reviews   | READ  | No        | Find reviews by topic     |
| analyze_review_patterns     | Reviews   | READ  | No        | Detect trends/patterns    |
| reply_to_review             | Reviews   | WRITE | YES       | Post review reply         |
| get_business_stats          | Stats     | READ  | No        | Overall metrics           |
| get_location_health         | Stats     | READ  | No        | Health check              |
| get_activity_summary        | Stats     | READ  | No        | Daily briefing            |
| get_urgent_alerts           | Stats     | READ  | No        | Urgent items              |
| get_pending_actions         | Stats     | READ  | No        | Pending replies           |
| get_business_insights       | Stats     | READ  | No        | AI analysis               |
| create_post                 | Posts     | WRITE | YES       | Publish GBP post          |
| update_location_info        | Profile   | WRITE | YES       | Update profile            |
| update_profile_field        | Profile   | WRITE | YES       | Update single field       |
| search_knowledge_base       | Knowledge | READ  | No        | Search FAQ/policies       |

**Total**: 15 tools (11 READ, 4 WRITE)
