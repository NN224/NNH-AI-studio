# Daily Brief Generator - Automation Function

## Overview

This Inngest function runs **every morning at 7 AM** to automatically generate:

1. **Review Reply Drafts** - AI-generated responses for unreplied reviews
2. **Post Suggestions** - Fresh content ideas for Google Business Profile

Users wake up to find **actionable suggestions** waiting in their Overview dashboard!

---

## How It Works

### 🕐 Schedule

- **Cron**: `0 7 * * *` (7 AM daily)
- Runs before most users start their day

### 🔄 Processing Flow

```
1. Get Active Locations
   ↓
2. For Each Location:
   ├─→ Find Unreplied Reviews (last 48h)
   ├─→ Generate AI Reply Drafts
   ├─→ Save to reviewDrafts table
   ├─→ Generate Post Suggestion
   └─→ Save to suggestedPosts table

3. Return Stats
```

---

## Features

### ✅ Review Reply Drafts

**Criteria:**

- Reviews without replies from last **48 hours**
- Max **5 reviews** per location per run
- Skips reviews that already have drafts

**AI Generation:**

- Uses **Business DNA** for personalized tone
- Adapts to review rating (positive/negative/neutral)
- Calculates **confidence score** (65%-88%)
- Writes in **same language** as review

**Confidence Scoring:**

- **88%**: Positive reviews (4-5 stars)
- **75%**: Neutral reviews (3 stars)
- **65%**: Negative reviews (1-2 stars)
- Adjusted based on comment presence

---

### 📱 Post Suggestions

**Criteria:**

- **One post** per location per run
- Only if no pending post from last **7 days**

**AI Generation:**

- Uses Business DNA for voice/tone
- Analyzes **recent reviews** for context
- Suggests optimal post type (STANDARD/EVENT/OFFER/ALERT)
- Generates **image prompt** for visuals

**Post Types:**

- `STANDARD`: General updates
- `EVENT`: Special occasions
- `OFFER`: Promotions
- `ALERT`: Important announcements

---

## Database Schema

### reviewDrafts

```typescript
{
  id: uuid;
  reviewId: uuid(FK);
  locationId: uuid(FK);
  draftReply: text;
  confidence: numeric(5, 4); // 0.0000 - 1.0000
  status: "pending" | "approved" | "rejected" | "edited";
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

### suggestedPosts

```typescript
{
  id: uuid;
  locationId: uuid(FK);
  content: text;
  imageUrl: text(nullable);
  imagePrompt: text;
  topicType: "STANDARD" | "EVENT" | "OFFER" | "ALERT";
  status: "pending" | "approved" | "rejected";
  scheduledFor: date(nullable);
  createdAt: timestamp;
  updatedAt: timestamp;
}
```

---

## Rate Limiting

To avoid API throttling:

- **1 second** delay between AI generations
- **2 seconds** delay between locations
- **Max 5 reviews** per location
- **Concurrency**: 5 locations at a time

---

## Example Output

### Stats Returned

```json
{
  "success": true,
  "stats": {
    "locationsProcessed": 42,
    "draftsCreated": 87,
    "postsCreated": 38,
    "errors": 0
  }
}
```

---

## Monitoring

Check Inngest dashboard for:

- Execution time
- Success/failure rate
- Retry attempts
- Error logs

---

## Testing

### Manual Trigger (Dev)

```bash
# Via Inngest dashboard
# Or use API:
POST /api/inngest
{
  "name": "inngest/function.run",
  "data": {
    "functionId": "generate-daily-brief"
  }
}
```

### Verify Output

```sql
-- Check drafts created today
SELECT COUNT(*)
FROM review_drafts
WHERE created_at >= CURRENT_DATE;

-- Check posts created today
SELECT COUNT(*)
FROM suggested_posts
WHERE created_at >= CURRENT_DATE;
```

---

## Dependencies

- **AI Model**: Gemini 2.0 Flash (`AI_CONFIG.chatModel`)
- **Database**: Drizzle ORM
- **Tables**: reviews, locations, businessDna, reviewDrafts, suggestedPosts
- **Auth**: Filters out suspended/deleted users

---

## Error Handling

- Continues processing other locations on error
- Logs errors to console
- Returns error count in stats
- Inngest auto-retries failed runs

---

## Future Enhancements

- [ ] Multi-language support
- [ ] Image generation for posts
- [ ] Sentiment-based priority scoring
- [ ] A/B testing different prompts
- [ ] User feedback loop for improvement
- [ ] Weekly digest instead of daily for some locations

---

## Related Files

- `app/data/overview.ts` - Read data
- `app/actions/overview.ts` - Approve/reject actions
- `components/dashboard/overview/` - UI components
- `app/(dashboard)/dashboard/locations/[id]/page.tsx` - Overview page
