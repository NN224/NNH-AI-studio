# 📅 Day 22: AI Usage Dashboard

**الأولوية:** 🟡 High | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ AI usage tracking and analytics
- ✅ Cost per user/location
- ✅ Model performance metrics
- ✅ Usage limits monitoring

## 📋 المهام

### Task 1: AI Usage Tracking Schema (1h)

```sql
CREATE TABLE ai_usage_logs (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),
  model TEXT, -- 'gemini-2.0-flash', 'claude-haiku', etc.
  operation TEXT, -- 'review_reply', 'sentiment_analysis', etc.
  tokens_used INTEGER,
  cost DECIMAL(10,6),
  response_time INTEGER,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Task 2: AI Usage Actions (2h)

```typescript
export const getAIUsageStats = createSafeAction(
  z.object({ period: z.enum(["7d", "30d", "90d"]) }),
  async (input, ctx) => {
    // Total tokens used
    // Cost by model
    // Usage by operation type
    // Top users by AI usage
  },
);
```

### Task 3: AI Dashboard Page (3h)

- Total AI cost card
- Usage by model chart
- Usage by operation chart
- Top users table
- Cost optimization recommendations

## ✅ Checklist

- [ ] AI usage tracked accurately
- [ ] Costs calculated correctly
- [ ] Charts display insights
- [ ] Performance acceptable
