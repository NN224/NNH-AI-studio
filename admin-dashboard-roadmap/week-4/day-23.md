# 📅 Day 23: Location Analytics

**الأولوية:** 🟡 High | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ Location performance dashboard
- ✅ Review sentiment trends
- ✅ Sync status monitoring
- ✅ Geographic distribution

## 📋 المهام

### Task 1: Location Analytics Action (2h)

```typescript
export const getLocationAnalytics = createSafeAction(
  z.object({}),
  async (input, ctx) => {
    // Total locations
    // Active vs inactive
    // Average rating
    // Review volume by location
    // Sync success rate
  },
);
```

### Task 2: Location Analytics Page (3h)

- Overview cards (Total, Active, Avg Rating)
- Location performance table
- Review sentiment distribution
- Geographic map (optional)
- Sync health status

### Task 3: Location Health Checks (1h)

- Identify locations with sync issues
- Identify locations with low ratings
- Identify locations needing attention
- Alert creation for problematic locations

## ✅ Checklist

- [ ] Analytics display correctly
- [ ] Health checks identify issues
- [ ] Actionable insights provided
- [ ] Performance optimized
