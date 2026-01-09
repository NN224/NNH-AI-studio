# 📅 Day 11: Bulk Operations

**الأولوية:** 🟡 High | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ Select multiple users (checkboxes)
- ✅ Bulk suspend
- ✅ Bulk delete
- ✅ Bulk export

## 📋 المهام

### Task 1: Bulk Actions UI (2h)

- Checkbox column in users table
- Select all checkbox
- Bulk action toolbar when users selected
- Action buttons (Suspend Selected, Delete Selected, Export Selected)

### Task 2: Bulk Suspend/Delete Actions (2h)

```typescript
export const bulkSuspendUsers = createSafeAction(
  z.object({ userIds: z.array(z.string().uuid()), reason: z.string() }),
  async (input, ctx) => {
    // Suspend multiple users
    // Log each action
    return { suspended: number };
  },
);
```

### Task 3: Progress Indicators (2h)

- Show progress bar for bulk operations
- Display success/error count
- Toast notifications

## ✅ Checklist

- [ ] Select multiple users works
- [ ] Bulk suspend works
- [ ] Bulk delete works
- [ ] Progress feedback clear
- [ ] Error handling for partial failures
