# 📅 Day 9: User Details Page + Analytics

**الأولوية:** 🟡 High | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ User detail page (`/admin/users/[id]`)
- ✅ User statistics and analytics
- ✅ Activity timeline
- ✅ Associated locations and reviews

## 📋 المهام

### Task 1: User Details Action (1.5h)

```typescript
export const getUserDetails = createSafeAction(
  z.object({ userId: z.string().uuid() }),
  async (input, ctx) => {
    // Fetch user + locations + reviews + google accounts
    // Calculate stats (total locations, reviews, AI usage)
    return userDetails;
  },
);
```

### Task 2: User Details Page (3h)

- Overview card (name, email, created date, status)
- Statistics grid (locations, reviews, AI responses)
- Recent activity timeline
- Associated Google accounts

### Task 3: Activity Timeline Component (1.5h)

- Show user's recent actions
- Location syncs, reviews replied to, etc.
- Paginated list

## ✅ Checklist

- [ ] User details page loads correctly
- [ ] All stats calculated accurately
- [ ] Timeline shows recent activity
- [ ] Navigation back to users list
