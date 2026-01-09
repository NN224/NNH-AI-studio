# 📅 Day 16: Subscription Management

**الأولوية:** 🔴 Critical | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ Subscriptions list page
- ✅ Subscription details view
- ✅ Manual subscription updates
- ✅ Subscription status filters

## 📋 المهام

### Task 1: Subscriptions Actions (2h)

```typescript
export const listSubscriptions = createSafeAction(
  z.object({ status: z.enum(["active", "canceled", "past_due"]).optional() }),
  async (input, ctx) => {
    // Fetch subscriptions from Stripe or database
    // Include customer info
    // Calculate totals
  },
);

export const updateSubscription = createSafeAction(
  z.object({ subscriptionId: z.string(), status: z.string() }),
  async (input, ctx) => {
    // Update subscription via Stripe API
    // Log admin activity
  },
);
```

### Task 2: Subscriptions Page (3h)

- Subscriptions table (Customer, Plan, Status, MRR, Next billing)
- Status badges (Active, Canceled, Past Due)
- Filter by status
- Search by customer

### Task 3: Subscription Detail Modal (1h)

- Full subscription info
- Payment history
- Update plan button
- Cancel subscription button

## ✅ Checklist

- [ ] Subscriptions list loads
- [ ] Filters work correctly
- [ ] Manual updates work
- [ ] Stripe API integration tested
