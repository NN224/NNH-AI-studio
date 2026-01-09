# 📅 Day 18: MRR/ARR Tracking

**الأولوية:** 🟡 High | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ Historical MRR/ARR data
- ✅ Growth rate calculations
- ✅ Forecasting
- ✅ Cohort analysis

## 📋 المهام

### Task 1: Revenue Metrics Schema (1h)

```sql
CREATE TABLE revenue_metrics (
  id UUID PRIMARY KEY,
  date DATE NOT NULL,
  mrr DECIMAL(10,2),
  arr DECIMAL(10,2),
  active_subscriptions INTEGER,
  new_subscriptions INTEGER,
  canceled_subscriptions INTEGER,
  churn_rate DECIMAL(5,2)
);
```

### Task 2: Daily Revenue Calculation Job (2h)

```typescript
export const calculateDailyRevenue = inngest.createFunction(
  { cron: "0 1 * * *" }, // Daily at 1 AM
  async () => {
    // Calculate MRR
    // Calculate ARR
    // Calculate churn
    // Store in revenue_metrics
  },
);
```

### Task 3: MRR/ARR Dashboard (3h)

- Historical MRR chart
- ARR projection
- Growth rate display
- Comparison with previous periods

## ✅ Checklist

- [ ] Metrics calculated accurately
- [ ] Historical data stored
- [ ] Charts show trends
- [ ] Forecasting reasonable
