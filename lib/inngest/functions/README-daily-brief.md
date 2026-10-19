# Daily Brief Generator - Automation Function

## Overview

This Inngest function runs **every morning** (cron: `0 3 * * *`) to automatically generate:

1. **Review Reply Drafts** - AI-generated responses for unreplied reviews (from the last 48 hours)
2. **Post Suggestions** - Fresh content ideas for Google Business Profile

Users wake up to find **actionable suggestions** waiting in their Overview dashboard.

---

## Single Code Path Architecture

All core business logic and database queries are centralized in `lib/services/daily-brief-service.ts`.
The Inngest function acts strictly as an orchestrator:

```
Inngest: generateDailyBrief (generate-daily-brief.ts)
  │
  ├─→ Step 1: get-active-locations
  │      └─ Filters active locations whose owners are entitled to dailyBrief
  │
  ├─→ Step 2: expire-stale-suggestions
  │      └─ Marks pending suggestions older than 14 days as rejected
  │
  └─→ Step 3: process-locations
         └─ Calls dailyBriefService.generateDailyBrief({ locationId, userId }) for each location
```

---

## Features & Implementation Details

### ✅ Review Reply Drafts

- Restricts to reviews with `isReplied = false` from the last **48 hours** (`reviews.reviewDate >= lookbackDate`)
- Uses bounded column selects (never selects 768-dim embeddings to minimize database egress)
- Single `inArray` query for existing drafts and agent actions (avoids N+1 per-review queries)
- Max **5 reviews** per location per run
- Uses **Business DNA** for voice, tone, and language style
- Strict prompt rules: real rating & review count, HARD RULE against hallucinating numbers or awards
- Confidence scoring: 88% (positive), 75% (neutral), 65% (negative), adjusted by comment presence

### 📱 Post Suggestions

- Generated if no pending suggested post exists from the last **7 days**
- Analyzes Business DNA, SEO keywords, and recent post topics to avoid repetition
- Post types: `STANDARD`, `EVENT`, `OFFER`, `ALERT`
- Content sanitized via `sanitizeRatingClaims` against actual rating
- Random non-logo photo picked from media (preferring unused in last 7 days)

### 📊 AI Token Usage & Cost Tracking

- Daily brief generation tracks aggregated token usage per location with `trackAIUsage({ actionType: "daily_brief", ... })`
- On-demand post regeneration checks quota via `assertQuota(userId, "postsPerMonth")` and records usage with `trackAIUsage({ actionType: "post", ... })`

---

## Related Files

- `lib/services/daily-brief-service.ts` - Single source of truth for generation logic
- `lib/inngest/functions/generate-daily-brief.ts` - Inngest cron & orchestration function
- `app/data/overview.ts` - Read-only DAL for overview dashboard
- `app/actions/overview.ts` - Server actions (approve/reject/regenerate)
