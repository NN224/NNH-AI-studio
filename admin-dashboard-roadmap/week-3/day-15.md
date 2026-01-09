# 📅 Day 15: Revenue Dashboard + Stats

**الأولوية:** 🔴 Critical | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ Revenue dashboard page
- ✅ MRR (Monthly Recurring Revenue) tracking
- ✅ Revenue charts and trends
- ✅ Top customers view

## 📋 المهام

### Task 1: Revenue Stats Action (2h)

```typescript
export const getRevenueStats = createSafeAction(
  z.object({ period: z.enum(["7d", "30d", "90d", "1y"]) }),
  async (input, ctx) => {
    // Calculate MRR, ARR
    // Get revenue by period
    // Calculate growth rate
    // Top customers by revenue
  },
);
```

### Task 2: Revenue Dashboard Page (3h)

**File:** `app/(dashboard)/dashboard/admin/revenue/page.tsx`

- Revenue overview cards (MRR, ARR, Total Revenue)
- Revenue trend chart (Line chart)
- Revenue by plan (Pie chart)
- Top customers table

### Task 3: Charts Integration (1h)

```bash
# Chart.js already installed from Week 1
```

- Line chart for revenue trend
- Pie chart for revenue by plan
- Bar chart for monthly comparison

## ✅ Checklist

- [ ] Revenue stats calculated correctly
- [ ] Charts display data accurately
- [ ] Responsive design
- [ ] No data handling (empty state)
