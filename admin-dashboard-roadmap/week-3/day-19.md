# 📅 Day 19: Churn Analysis

**الأولوية:** 🟡 High | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ Churn rate tracking
- ✅ Cancellation reasons
- ✅ At-risk customers identification
- ✅ Retention strategies dashboard

## 📋 المهام

### Task 1: Churn Tracking (2h)

```typescript
export const getChurnAnalysis = createSafeAction(
  z.object({ period: z.string() }),
  async (input, ctx) => {
    // Calculate churn rate
    // Identify canceled subscriptions
    // Analyze cancellation reasons
    // Identify at-risk customers
  },
);
```

### Task 2: Churn Dashboard (2h)

- Churn rate chart
- Cancellation reasons pie chart
- At-risk customers list
- Win-back campaign suggestions

### Task 3: At-Risk Identification (2h)

- Failed payments
- Low usage
- Support tickets
- Risk score calculation

## ✅ Checklist

- [ ] Churn rate accurate
- [ ] At-risk identification working
- [ ] Actionable insights provided
- [ ] Integration with email alerts
