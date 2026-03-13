# Server Actions Reference

> **All mutations go through Server Actions** in `app/actions/`.
> **Total:** 51 action files organized by feature
> _Last updated: March 2026_

---

## Quick Reference by Category

### Core Business
| File | Purpose | Key Actions |
|------|---------|-------------|
| `auth.ts` | Authentication | `signOutAction` |
| `locations.ts` | Location management | `getLocationAction`, `updateLocation` |
| `location-settings.ts` | Location config | `updateLocationSettingsAction`, `deleteLocationAction` |
| `reviews.ts` | Review management | `postReply`, `fetchAndSyncReviews`, `triggerBatchReplyAction` |
| `posts.ts` | Post management | `createPostAction`, `deletePostAction`, `generatePostContentAction` |
| `post-templates.ts` | Post templates | `getTemplatesAction`, `createTemplateAction`, `deleteTemplateAction` |
| `media.ts` | Media uploads | `uploadMediaToGoogleAction`, `getMediaAction` |
| `attributes.ts` | Business attributes | `getGroupedAttributes`, `updateLocationAttributes` |

### Reviews & AI
| File | Purpose | Key Actions |
|------|---------|-------------|
| `ai-reply.ts` | AI reply generation | `generateReviewReply` |
| `auto-reply.ts` | Auto-reply settings | `updateAutoReplyPreferences`, `getAutoReplyPreferences` |
| `ai-learning.ts` | AI improvement | `learnFromEditAction` |
| `review-patterns.ts` | Pattern analysis | `getReviewTopicsAction`, `getPatternSummaryAction` |

### Chat & Agent
| File | Purpose | Key Actions |
|------|---------|-------------|
| `chat.ts` | Owner chat | Chat session management |
| `public-chat.ts` | Widget chat | Public chat endpoints |

### Business DNA & Knowledge
| File | Purpose | Key Actions |
|------|---------|-------------|
| `brand-dna.ts` | Business DNA | DNA CRUD operations |
| `knowledge-base.ts` | Knowledge base | KB entry management |
| `embeddings.ts` | Semantic search | `hybridSearchReviewsAction`, `findSimilarReviewsAction` |
| `ai-description.ts` | AI descriptions | `generateDescription` |

### Insights & Analytics
| File | Purpose | Key Actions |
|------|---------|-------------|
| `insights.ts` | Insights tab | `getInsightsPerformance`, `getQuickStats` |
| `insight-events.ts` | Insight events | `getInsightEvents` |
| `performance.ts` | Performance data | Performance metrics actions |
| `analytics/index.ts` | Analytics hub | Analytics aggregation |
| `analytics/advanced/sentiment.ts` | Sentiment analysis | Advanced sentiment |
| `analytics/advanced/anomalies.ts` | Anomaly detection | Anomaly alerts |

### SEO & Keywords
| File | Purpose | Key Actions |
|------|---------|-------------|
| `keywords.ts` | Keyword tracking | Keyword CRUD, rank checks |
| `geo-grid.ts` | Geo-grid analysis | Grid configuration, results |
| `competitors.ts` | Competitor tracking | `getCompetitors`, competitor monitoring |
| `predictions.ts` | AI predictions | Performance predictions |

### Overview & Reports
| File | Purpose | Key Actions |
|------|---------|-------------|
| `overview.ts` | Overview tab | `approveReviewDraft`, `approveSuggestedPost` |
| `daily-brief.ts` | Daily briefings | Briefing generation |
| `improvement-plans.ts` | Improvement suggestions | Plan generation |
| `reports.ts` | Scheduled reports | Report configuration |

### Notifications
| File | Purpose | Key Actions |
|------|---------|-------------|
| `notification-settings.ts` | Location notifications | `updateNotificationSettings` |
| `notification-preferences.ts` | User preferences | `getNotificationPreferencesAction`, `updateNotificationPreferencesAction` |

### Billing & Subscription
| File | Purpose | Key Actions |
|------|---------|-------------|
| `subscription.ts` | Subscription status | `getSubscriptionStatus`, AI access checks |
| `stripe.ts` | Stripe integration | `createCheckoutAction`, `createPortalSession` |

### Sync & Search
| File | Purpose | Key Actions |
|------|---------|-------------|
| `sync-enhanced.ts` | Manual sync | `syncLocationAction` |
| `search.ts` | Search functionality | `searchPlacesAction`, `suggestRelatedCategoriesAction` |

### Admin (app/actions/admin/)
| File | Purpose | Key Actions |
|------|---------|-------------|
| `users.ts` | User management | User CRUD, suspension |
| `revenue.ts` | Revenue tracking | MRR, churn metrics |
| `health-checks.ts` | System health | Health monitoring |
| `alerts.ts` | System alerts | Alert management |
| `activity.ts` | Activity logs | Admin audit trail |
| `types.ts` | Shared types | Admin type definitions |

### Owner Tools (app/actions/owner/)
| File | Purpose | Key Actions |
|------|---------|-------------|
| `diagnostics.ts` | System diagnostics | Debug tools |
| `owner-health.ts` | Owner health check | System status |
| `code-audit.ts` | Code audit | Code analysis |
| `advanced-code-audit.ts` | Advanced audit | Deep code analysis |

---

## Action Factory

All actions use `createSafeAction` from `lib/safe-action.ts`:

```typescript
import { createSafeAction } from "@/lib/safe-action";

export const myAction = createSafeAction(
  zodSchema, // Input validation
  async (input, ctx) => {
    // ctx provides:
    // - ctx.user: Authenticated user
    // - ctx.db: Database client
    // - ctx.supabase: Supabase client
    // - ctx.requestId: Unique ID for debugging
    // - ctx.helpers: Utility functions

    return result;
  },
);
```

### Context Helpers

```typescript
ctx.helpers.verifyAccountOwnership(accountId);   // Check if user owns account
ctx.helpers.verifyLocationOwnership(locationId); // Check if user owns location
ctx.helpers.verifyReviewOwnership(reviewId);     // Check if user owns review
ctx.helpers.getUserGoogleAccount();              // Get linked Google account
ctx.helpers.getFullGoogleAccount();              // Get account with tokens
ctx.helpers.triggerEvent(name, data);            // Fire Inngest event
```

### Return Type

All actions return `ActionState<T>`:

```typescript
type ActionState<T> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>; // Zod field errors
  requestId?: string;   // For debugging
  code?: string;        // Error code
  requiredPlan?: string; // For billing errors
};
```

---

## Reviews Actions

### reviews.ts

Main review operations.

```typescript
// Post a reply to Google
postReply({ reviewId, reply })

// Sync reviews from Google
fetchAndSyncReviews({ locationId })

// Trigger batch reply generation
triggerBatchReplyAction({ locationId, reviewIds })

// Get paginated reviews
getReviewsPageAction({ locationId, page, filters })
```

### ai-reply.ts

AI reply generation.

```typescript
// Generate AI reply for a review
generateReviewReply({ reviewId, locationId })
```

### auto-reply.ts

Auto-reply configuration.

```typescript
// Get current preferences
getAutoReplyPreferences({ locationId })

// Update preferences
updateAutoReplyPreferences({ locationId, settings })
```

### review-patterns.ts

Pattern detection and analysis.

```typescript
// Get review topics
getReviewTopicsAction({ locationId, period })

// Get pattern summary
getPatternSummaryAction({ locationId })

// Get unaddressed complaints
getUnaddressedComplaintsAction({ locationId })

// Get rating distribution
getRatingDistributionAction({ locationId })

// Get rating trend
getRatingTrendAction({ locationId, period })
```

---

## Posts Actions

### posts.ts

Post management.

```typescript
// Get posts for location
getPostsAction({ locationId, page, status })

// Create a new post
createPostAction({ locationId, content, mediaUrl, topicType, scheduledFor })

// Delete a post
deletePostAction({ postId })

// Generate AI post content
generatePostContentAction({ locationId, topic, tone })
```

### post-templates.ts

Template management.

```typescript
// Get all templates
getTemplatesAction({ locationId })

// Create template
createTemplateAction({ locationId, title, content, topicType })

// Delete template
deleteTemplateAction({ templateId })

// Track template usage
incrementTemplateUsageAction({ templateId })
```

---

## Insights & Analytics Actions

### insights.ts

Insights tab data.

```typescript
// Get performance metrics
getInsightsPerformance({ locationId, period })

// Get quick stats
getQuickStats({ locationId })

// Get search keywords
getSearchKeywordsAction({ locationId })
```

### competitors.ts

Competitor tracking.

```typescript
// Get tracked competitors
getCompetitors({ locationId })

// Add competitor
addCompetitor({ locationId, placeId })

// Remove competitor
removeCompetitor({ competitorId })
```

### keywords.ts

SEO keyword tracking.

```typescript
// Get keywords
getKeywords({ locationId })

// Add keyword
addKeyword({ locationId, keyword })

// Remove keyword
removeKeyword({ keywordId })

// Trigger rank check
checkKeywordRank({ keywordId })
```

### geo-grid.ts

Geographic grid analysis.

```typescript
// Get grid config
getGeoGridConfig({ locationId })

// Update grid config
updateGeoGridConfig({ locationId, config })

// Get grid results
getGeoGridResults({ configId })
```

---

## Business DNA Actions

### brand-dna.ts

Business personality configuration.

```typescript
// Get DNA for location
getBusinessDna({ locationId })

// Update DNA
updateBusinessDna({ locationId, voiceTone, languageStyle, keyPhrases, ... })
```

### knowledge-base.ts

Knowledge base management.

```typescript
// Get all entries
getKnowledgeBase({ locationId })

// Add entry
addKnowledgeEntry({ locationId, title, content, category })

// Update entry
updateKnowledgeEntry({ entryId, content })

// Delete entry
deleteKnowledgeEntry({ entryId })
```

### embeddings.ts

Semantic search operations.

```typescript
// Hybrid search reviews
hybridSearchReviewsAction({ locationId, query })

// Find similar reviews
findSimilarReviewsAction({ reviewId, limit })

// Cluster reviews by topic
clusterReviewsAction({ locationId })
```

---

## Location Actions

### locations.ts

Location management.

```typescript
// Get location details
getLocationAction({ locationId })

// Update location info
updateLocation({ locationId, name, phone, website, ... })
```

### location-settings.ts

Location configuration.

```typescript
// Update settings (auto-reply, notifications)
updateLocationSettingsAction({ locationId, settings })

// Delete location (with ownership verification)
deleteLocationAction({ locationId })
```

### attributes.ts

Business attributes (hours, services, etc).

```typescript
// Get grouped attributes
getGroupedAttributes({ locationId })

// Update attributes
updateLocationAttributes({ locationId, attributes })

// Get attribute options
getLocationAttributesAction({ locationId })
```

---

## Sync Actions

### sync-enhanced.ts

Manual sync operations.

```typescript
// Trigger full location sync
syncLocationAction({ locationId })
```

---

## Notification Actions

### notification-settings.ts

Location-level notification settings.

```typescript
// Update location notification settings
updateNotificationSettings({ locationId, settings })
```

### notification-preferences.ts

User-level preferences.

```typescript
// Get preferences
getNotificationPreferencesAction()

// Update preferences
updateNotificationPreferencesAction({ emailEnabled, digestTime, ... })
```

---

## Billing Actions

### subscription.ts

Subscription status and AI access.

```typescript
// Get subscription status
getSubscriptionStatus()

// Check AI access
hasAIAccess({ feature })
```

### stripe.ts

Stripe integration.

```typescript
// Create checkout session
createCheckoutAction({ planId, interval })

// Create customer portal session
createPortalSession()
```

---

## Admin Actions

### admin/users.ts

User management (admin only).

```typescript
// Get all users with stats
getUsers({ page, search })

// Suspend user
suspendUser({ userId, reason })

// Unsuspend user
unsuspendUser({ userId })
```

### admin/revenue.ts

Revenue metrics.

```typescript
// Get MRR
getMRR()

// Get churn rate
getChurnRate({ period })

// Get revenue breakdown
getRevenueBreakdown()
```

### admin/health-checks.ts

System health monitoring.

```typescript
// Run all health checks
runHealthChecks()

// Get health history
getHealthHistory({ days })
```

### admin/alerts.ts

System alerts.

```typescript
// Get active alerts
getAlerts()

// Resolve alert
resolveAlert({ alertId })
```

---

## Owner Tools

### owner/diagnostics.ts

Debug and diagnostic tools.

```typescript
// Run diagnostics
runDiagnostics({ locationId })

// Get system info
getSystemInfo()
```

### owner/owner-health.ts

Owner-specific health checks.

```typescript
// Check owner health
checkOwnerHealth()
```

### owner/code-audit.ts

Code quality checks.

```typescript
// Run code audit
runCodeAudit({ path })
```

---

## Error Codes

| Code | Description | Client Action |
|------|-------------|---------------|
| `UNAUTHORIZED` | Not logged in | Redirect to `/login` |
| `FORBIDDEN` | No access to resource | Show error message |
| `PLAN_REQUIRED` | Feature needs upgrade | Show upgrade modal |
| `VALIDATION_ERROR` | Invalid input | Highlight form fields |
| `NOT_FOUND` | Resource doesn't exist | Show not found |
| `RATE_LIMITED` | Too many requests | Show cooldown timer |
| `EXTERNAL_API_ERROR` | Google/Stripe failed | Show retry option |
| `SYNC_IN_PROGRESS` | Already syncing | Show progress |

---

## Client Usage Patterns

### Basic Action Call

```typescript
const result = await myAction(input);

if (result.success) {
  toast.success("Done!");
  // Use result.data
} else {
  toast.error(result.error);
}
```

### With useTransition

```typescript
const [isPending, startTransition] = useTransition();

const handleClick = () => {
  startTransition(async () => {
    const result = await myAction(input);
    // Handle result
  });
};

<Button onClick={handleClick} disabled={isPending}>
  {isPending ? "Loading..." : "Submit"}
</Button>
```

### With Error Code Handling

```typescript
const result = await myAction(input);

if (!result.success) {
  switch (result.code) {
    case "PLAN_REQUIRED":
      showUpgradeModal(result.requiredPlan);
      break;
    case "RATE_LIMITED":
      toast.error("Too many requests. Try again later.");
      break;
    default:
      toast.error(result.error ?? "Something went wrong");
  }
}
```

---

_See [PATTERNS.md](./PATTERNS.md) for complete code examples._
