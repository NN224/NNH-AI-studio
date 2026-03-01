# Database Schema Reference

> **Source of truth:** `lib/db/schema.ts`
> **Total:** 59 tables, 27 enums
> _Last updated: March 2026_

---

## Quick Reference

| Category | Tables | Description |
|----------|--------|-------------|
| Core Business | 10 | Users, locations, reviews, posts, media |
| Business DNA & Knowledge | 6 | Brand voice, knowledge base, learning |
| SEO & Keywords | 4 | Keyword tracking, geo-grid analysis |
| Competitors | 5 | Competitor monitoring & insights |
| Analytics & Predictions | 6 | Metrics, anomalies, predictions |
| AI Agent | 10 | Chat, interactions, actions, guardrails |
| Review Analysis | 2 | Patterns, semantic search |
| Notifications | 3 | User notification settings |
| Reports | 4 | Scheduled reports, briefings |
| Admin & System | 9 | Subscriptions, logs, tickets |

---

## Core Business Tables

### profiles
User profile synced from Supabase Auth.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Matches auth.users.id |
| email | text | User email |
| fullName | text | Display name |
| subscriptionTier | enum | free, starter, pro, agency |
| subscriptionStatus | text | active, canceled, etc. |
| isSuspended | boolean | Account suspension flag |

### googleAccounts
Linked Google Business accounts with OAuth tokens.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Account ID |
| profileId | uuid (FK) | Owner user |
| googleEmail | text | Google account email |
| accessToken | text | OAuth access token |
| refreshToken | text | OAuth refresh token |
| connectionStatus | enum | connected, disconnected, expired |

### googleCategories
Google Business category reference data.

| Column | Type | Description |
|--------|------|-------------|
| id | text (PK) | Category ID |
| displayName | text | Localized name |
| parentId | text | Parent category |

### locations
Google Business Profile locations.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Location ID |
| accountId | uuid (FK) | Google account |
| googleLocationId | text | GBP location ID |
| name | text | Business name |
| address, phone, website | text | Contact info |
| primaryCategory | text | Main category |
| averageRating | real | Cached avg rating |
| totalReviews | integer | Cached review count |
| settings | jsonb | Auto-reply, notifications |
| syncStatus | enum | success, failed, partial, in_progress |

### reviews
Customer reviews from Google.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Review ID |
| locationId | uuid (FK) | Location |
| googleReviewId | text | GBP review ID |
| reviewerName | text | Customer name |
| rating | integer | 1-5 stars |
| comment | text | Review text |
| reply | text | Business reply |
| sentiment | text | positive, neutral, negative |
| embedding | vector(768) | Semantic embedding |
| priority | enum | urgent, high, medium, low, none |
| searchVector | tsvector | Full-text search |

### reviewDrafts
AI-generated reply drafts pending approval.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Draft ID |
| reviewId | uuid (FK) | Target review |
| draftReply | text | Generated reply |
| confidence | real | 0.0-1.0 score |
| status | text | pending, approved, rejected, edited |

### posts
Published posts to Google Business Profile.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Post ID |
| locationId | uuid (FK) | Location |
| googlePostId | text | GBP post ID |
| content | text | Post content |
| mediaUrl | text | Image URL |
| topicType | enum | STANDARD, EVENT, OFFER, ALERT |
| postState | enum | PROCESSING, LIVE, SCHEDULED, EXPIRED, REJECTED |
| publishedAt | timestamp | When published |

### postTemplates
Reusable post templates.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Template ID |
| locationId | uuid (FK) | Location |
| title | text | Template name |
| content | text | Template content |
| topicType | enum | Post type |
| usageCount | integer | Times used |

### suggestedPosts
AI-suggested posts (legacy, use `posts` for new).

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Post ID |
| locationId | uuid (FK) | Location |
| content | text | Suggested content |
| status | text | pending, approved, rejected, published |

### media
Uploaded media files.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Media ID |
| locationId | uuid (FK) | Location |
| googleMediaId | text | GBP media ID |
| googleUrl | text | Google-hosted URL |
| supabaseUrl | text | Supabase storage URL |
| category | text | LOGO, COVER, ADDITIONAL, etc. |
| mediaFormat | text | PHOTO, VIDEO |

---

## Business DNA & Knowledge Tables

### businessDna
Brand voice and personality configuration.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | DNA ID |
| locationId | uuid (FK) | Location |
| voiceTone | enum | formal, casual, friendly, witty, empathetic |
| languageStyle | enum | modern, traditional, direct |
| keyPhrases | jsonb | Phrases to use |
| avoidPhrases | jsonb | Phrases to avoid |
| customInstructions | text | Special instructions |

### dnaVersions
Version history for Business DNA changes.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Version ID |
| dnaId | uuid (FK) | Business DNA |
| version | integer | Version number |
| changes | jsonb | What changed |

### dnaPerformanceMetrics
Performance tracking for DNA effectiveness.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Metric ID |
| dnaId | uuid (FK) | Business DNA |
| period | text | daily, weekly, monthly |
| replyAcceptanceRate | real | % of approved replies |

### knowledgeBase
Business knowledge for AI context.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Entry ID |
| locationId | uuid (FK) | Location |
| title | text | Topic title |
| content | text | Knowledge content |
| category | text | FAQ, policy, product, etc. |
| embedding | vector(768) | Semantic embedding |

### businessMemory
Learned business context and preferences.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Memory ID |
| locationId | uuid (FK) | Location |
| memoryType | enum | fact, preference, instruction, context |
| content | text | Memory content |
| source | enum | explicit, inferred, learned |
| confidence | real | Confidence score |
| embedding | vector(768) | Semantic embedding |

### learnedPatterns
ML-learned patterns from user edits.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Pattern ID |
| locationId | uuid (FK) | Location |
| patternType | text | Type of pattern |
| originalText | text | AI-generated text |
| editedText | text | User-edited text |
| similarity | real | How similar |

---

## SEO & Keywords Tables

### keywords
Tracked keywords for rank monitoring.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Keyword ID |
| locationId | uuid (FK) | Location |
| keyword | text | Search term |
| taskStatus | enum | pending, processing, completed, failed |
| currentRank | integer | Current position |
| previousRank | integer | Previous position |

### rankHistory
Historical keyword rankings.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | History ID |
| keywordId | uuid (FK) | Keyword |
| rank | integer | Position |
| checkedAt | timestamp | When checked |

### geoGridConfigs
Geographic grid configuration for local rank tracking.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Config ID |
| locationId | uuid (FK) | Location |
| gridSize | integer | Grid dimensions |
| centerLat, centerLng | real | Center coordinates |
| radiusKm | real | Search radius |

### geoGridResults
Results from geo-grid rank checks.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Result ID |
| configId | uuid (FK) | Grid config |
| keywordId | uuid (FK) | Keyword |
| gridData | jsonb | Position data per cell |

---

## Competitors Tables

### competitors
Tracked competitor businesses.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Competitor ID |
| locationId | uuid (FK) | Our location |
| googlePlaceId | text | Competitor's Place ID |
| name | text | Business name |
| rating | real | Current rating |
| reviewCount | integer | Total reviews |

### competitorTracking
Active competitor tracking configuration.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Tracking ID |
| locationId | uuid (FK) | Our location |
| competitorPlaceId | text | Competitor Place ID |
| isActive | boolean | Tracking enabled |

### competitorSnapshots
Historical competitor data snapshots.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Snapshot ID |
| competitorId | uuid (FK) | Competitor |
| rating | real | Rating at snapshot |
| reviewCount | integer | Reviews at snapshot |
| snapshotAt | timestamp | When captured |

### competitorChanges
Detected changes in competitor data.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Change ID |
| competitorId | uuid (FK) | Competitor |
| changeType | enum | rating_change, review_spike, new_photos, etc. |
| oldValue, newValue | text | Before/after |

### competitorInsights
AI-generated competitor insights.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Insight ID |
| locationId | uuid (FK) | Our location |
| insightType | enum | opportunity, threat, trend |
| content | text | Insight text |
| actionable | boolean | Has action items |

---

## Analytics & Predictions Tables

### historicalMetrics
Historical performance data.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Metric ID |
| locationId | uuid (FK) | Location |
| metricType | enum | views, calls, directions, website_clicks, etc. |
| value | real | Metric value |
| period | text | daily, weekly, monthly |
| recordedAt | timestamp | When recorded |

### locationPerformanceCache
Cached performance aggregations.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Cache ID |
| locationId | uuid (FK) | Location |
| period | text | Time period |
| data | jsonb | Aggregated metrics |
| expiresAt | timestamp | Cache expiry |

### anomalyDetections
Detected anomalies in metrics.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Anomaly ID |
| locationId | uuid (FK) | Location |
| anomalyType | enum | spike, drop, trend_change, unusual_pattern |
| severity | enum | critical, high, medium, low |
| metricName | text | Affected metric |
| description | text | What happened |

### predictions
AI predictions for future performance.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Prediction ID |
| locationId | uuid (FK) | Location |
| predictionType | enum | rating_trend, review_volume, ranking_change |
| predictedValue | real | Predicted value |
| confidence | real | Confidence score |
| timeframe | enum | week, month, quarter |

### insightEvents
Events for insights timeline.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Event ID |
| locationId | uuid (FK) | Location |
| eventType | text | Type of event |
| title | text | Event title |
| description | text | Event details |

### insightPredictions
Predictions specific to insights tab.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Prediction ID |
| locationId | uuid (FK) | Location |
| category | text | Prediction category |
| prediction | text | Prediction text |
| confidence | real | Confidence score |

---

## AI Agent Tables

### chats
Chat conversations with AI agent.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Chat ID |
| locationId | uuid (FK) | Location context |
| profileId | uuid (FK) | User |
| title | text | Chat title |
| status | text | active, archived |

### messages
Individual chat messages.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Message ID |
| chatId | uuid (FK) | Chat |
| role | text | user, assistant, system, tool |
| content | text | Message content |
| toolCalls | jsonb | Tool invocations |
| toolResults | jsonb | Tool responses |

### agentInteractions
Log of AI agent interactions.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Interaction ID |
| locationId | uuid (FK) | Location |
| interactionType | text | Type of interaction |
| userInput | text | What user asked |
| agentResponse | text | AI response |
| toolsUsed | jsonb | Tools invoked |
| tokensUsed | integer | Token count |

### agentActions
Autonomous agent actions.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Action ID |
| locationId | uuid (FK) | Location |
| actionType | enum | reply_review, create_post, update_profile, etc. |
| status | enum | pending, approved, rejected, executed, failed |
| payload | jsonb | Action data |
| requiresApproval | boolean | Needs human approval |

### agentGuardrails
Safety constraints for agent.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Guardrail ID |
| locationId | uuid (FK) | Location |
| ruleType | enum | auto_approve, require_approval, block |
| condition | jsonb | When rule applies |
| isActive | boolean | Rule enabled |

### agentChatSessions
Owner chat sessions with agent.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Session ID |
| locationId | uuid (FK) | Location |
| profileId | uuid (FK) | User |
| status | text | active, ended |

### agentChatMessages
Messages in owner chat sessions.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Message ID |
| sessionId | uuid (FK) | Session |
| role | text | user, assistant |
| content | text | Message |

### widgetChatSessions
Public widget chat sessions.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Session ID |
| locationId | uuid (FK) | Location |
| visitorId | text | Anonymous visitor |
| status | text | active, ended, handed_off |

### widgetChatMessages
Messages in widget sessions.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Message ID |
| sessionId | uuid (FK) | Session |
| role | text | visitor, assistant |
| content | text | Message |

### widgetHandoffRequests
Requests to hand off widget chat to human.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Request ID |
| sessionId | uuid (FK) | Widget session |
| reason | text | Why handoff needed |
| status | text | pending, accepted, rejected |

---

## Review Analysis Tables

### reviewPatterns
Detected patterns in reviews.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Pattern ID |
| locationId | uuid (FK) | Location |
| patternType | enum | praise, complaint, question, suggestion, mention |
| topic | text | What it's about |
| sentiment | text | Sentiment |
| frequency | integer | How often seen |
| exampleReviewIds | jsonb | Sample reviews |

### semanticSearchCache
Cached semantic search embeddings.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Cache ID |
| locationId | uuid (FK) | Location |
| query | text | Search query |
| queryEmbedding | vector(768) | Query embedding |
| results | jsonb | Cached results |
| expiresAt | timestamp | Cache expiry |

---

## Notification Tables

### notificationSettings
Location-level notification settings.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Settings ID |
| locationId | uuid (FK) | Location |
| newReviewEmail | boolean | Email on new review |
| negativeReviewEmail | boolean | Email on negative |
| weeklyDigestEmail | boolean | Weekly summary |
| autoReplyEnabled | boolean | Auto-reply active |

### notificationPreferences
User-level notification preferences.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Preferences ID |
| profileId | uuid (FK) | User |
| emailEnabled | boolean | Email notifications |
| digestTime | text | Preferred time |
| digestTimezone | text | User timezone |

### notifications
Sent notifications log.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Notification ID |
| profileId | uuid (FK) | Recipient |
| category | enum | review, alert, digest, system |
| priority | enum | urgent, high, normal, low |
| title | text | Notification title |
| content | text | Body |
| readAt | timestamp | When read |

---

## Reports Tables

### briefingHistory
Daily briefing cache.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Briefing ID |
| locationId | uuid (FK) | Location |
| content | text | Briefing content |
| stats | jsonb | Summary stats |
| expiresAt | timestamp | Cache expiry (+8 hours) |

### scheduledReports
Configured scheduled reports.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Schedule ID |
| locationId | uuid (FK) | Location |
| reportType | text | Type of report |
| schedule | text | CRON expression |
| recipients | jsonb | Email recipients |
| isActive | boolean | Schedule enabled |

### reportHistory
Generated report history.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Report ID |
| scheduleId | uuid (FK) | Schedule |
| generatedAt | timestamp | When generated |
| fileUrl | text | Report file URL |

### insightConversations
Conversations about insights.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Conversation ID |
| locationId | uuid (FK) | Location |
| topic | text | Insight topic |
| messages | jsonb | Conversation history |

---

## Admin & System Tables

### subscriptions
Stripe subscription data.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Subscription ID |
| profileId | uuid (FK) | User |
| stripeCustomerId | text | Stripe customer |
| stripeSubscriptionId | text | Stripe subscription |
| planId | text | free, starter, pro, agency |
| status | text | active, canceled, past_due |

### revenueMetrics
Revenue tracking for admin.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Metric ID |
| period | text | Month/year |
| mrr | real | Monthly recurring revenue |
| newSubscriptions | integer | New subs count |
| churn | real | Churn rate |

### systemHealthLogs
System health monitoring.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Log ID |
| service | text | Service name |
| status | text | healthy, degraded, down |
| details | jsonb | Health details |

### systemAlerts
System alerts for admins.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Alert ID |
| severity | text | critical, warning, info |
| message | text | Alert message |
| resolvedAt | timestamp | When resolved |

### adminActivityLogs
Admin action audit trail.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Log ID |
| adminId | uuid (FK) | Admin user |
| action | text | What was done |
| targetType | text | profiles, locations, etc. |
| targetId | uuid | Affected record |

### auditLogs
General audit logging.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Log ID |
| userId | uuid (FK) | User |
| action | text | Action performed |
| entity | text | Entity type |
| entityId | uuid | Entity ID |
| changes | jsonb | What changed |

### internalTickets
Support tickets.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Ticket ID |
| profileId | uuid (FK) | Reporter |
| category | enum | bug, feature, support, billing |
| priority | enum | critical, high, medium, low |
| status | enum | open, in_progress, resolved, closed |
| subject | text | Ticket title |
| description | text | Details |

### improvementPlans
Auto-generated improvement suggestions.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Plan ID |
| locationId | uuid (FK) | Location |
| category | text | reviews, profile, posts, etc. |
| suggestion | text | What to improve |
| impact | text | Expected impact |
| isCompleted | boolean | Done flag |

### aiUsageLog
AI API usage tracking.

| Column | Type | Description |
|--------|------|-------------|
| id | uuid (PK) | Log ID |
| profileId | uuid (FK) | User |
| model | text | AI model used |
| tokensIn | integer | Input tokens |
| tokensOut | integer | Output tokens |
| cost | real | Estimated cost |

---

## Enums Reference

### Subscription & Billing
```typescript
subscriptionTierEnum: ["free", "starter", "pro", "agency"]
```

### Connection Status
```typescript
connectionStatusEnum: ["connected", "disconnected", "expired"]
syncStatusEnum: ["success", "failed", "partial", "in_progress"]
```

### Business DNA
```typescript
voiceToneEnum: ["formal", "casual", "friendly", "witty", "empathetic"]
languageStyleEnum: ["modern", "traditional", "direct"]
```

### Posts
```typescript
postTopicTypeEnum: ["STANDARD", "EVENT", "OFFER", "ALERT"]
postStateEnum: ["PROCESSING", "LIVE", "SCHEDULED", "EXPIRED", "REJECTED"]
```

### Reviews
```typescript
reviewPriorityEnum: ["urgent", "high", "medium", "low", "none"]
reviewPatternTypeEnum: ["praise", "complaint", "question", "suggestion", "mention"]
```

### Keywords
```typescript
keywordTaskStatusEnum: ["pending", "processing", "completed", "failed"]
```

### Memory
```typescript
memoryTypeEnum: ["fact", "preference", "instruction", "context"]
memorySourceEnum: ["explicit", "inferred", "learned"]
```

### Agent Actions
```typescript
agentActionTypeEnum: ["reply_review", "create_post", "update_profile", "send_notification", "generate_report"]
agentActionStatusEnum: ["pending", "approved", "rejected", "executed", "failed"]
guardrailRuleTypeEnum: ["auto_approve", "require_approval", "block"]
```

### Analytics
```typescript
anomalyTypeEnum: ["spike", "drop", "trend_change", "unusual_pattern"]
anomalySeverityEnum: ["critical", "high", "medium", "low"]
predictionTypeEnum: ["rating_trend", "review_volume", "ranking_change"]
metricTypeEnum: ["views", "calls", "directions", "website_clicks", "bookings"]
predictionTimeframeEnum: ["week", "month", "quarter"]
```

### Competitors
```typescript
competitorChangeTypeEnum: ["rating_change", "review_spike", "new_photos", "description_update", "hours_change"]
competitorInsightTypeEnum: ["opportunity", "threat", "trend"]
```

### Notifications
```typescript
notificationPriorityEnum: ["urgent", "high", "normal", "low"]
notificationCategoryEnum: ["review", "alert", "digest", "system"]
```

### Support Tickets
```typescript
ticketPriorityEnum: ["critical", "high", "medium", "low"]
ticketStatusEnum: ["open", "in_progress", "resolved", "closed"]
ticketCategoryEnum: ["bug", "feature", "support", "billing"]
```

---

## Entity Relationships

```
profiles (1) ─────┬───── (N) googleAccounts
                  │
                  └───── (N) subscriptions

googleAccounts (1) ───── (N) locations

locations (1) ────┬───── (N) reviews
                  ├───── (N) posts
                  ├───── (N) media
                  ├───── (1) businessDna
                  ├───── (N) knowledgeBase
                  ├───── (N) keywords
                  ├───── (N) competitors
                  ├───── (N) chats
                  ├───── (N) agentActions
                  └───── (1) notificationSettings

reviews (1) ──────┬───── (N) reviewDrafts
                  └───── (N) reviewPatterns (via topics)

chats (1) ────────────── (N) messages

keywords (1) ─────────── (N) rankHistory
```

---

## Common Queries

### Verify ownership chain
```typescript
const location = await db.query.locations.findFirst({
  where: eq(locations.id, locationId),
  with: {
    googleAccount: {
      columns: { profileId: true },
    },
  },
});
const isOwner = location?.googleAccount?.profileId === userId;
```

### Get location with all relations
```typescript
const location = await db.query.locations.findFirst({
  where: eq(locations.id, locationId),
  with: {
    reviews: { limit: 10, orderBy: [desc(reviews.createdAt)] },
    businessDna: true,
    posts: { where: eq(posts.postState, "LIVE") },
  },
});
```

---

## Migrations

```bash
pnpm drizzle-kit generate  # Generate migration
pnpm drizzle-kit push      # Apply migration
pnpm drizzle-kit studio    # Visual browser
```

Migration files: `/drizzle/` directory

---

_See [ARCHITECTURE.md](./ARCHITECTURE.md) for data flow patterns._
