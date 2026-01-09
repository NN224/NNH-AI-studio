# 📅 Day 10: User Actions (Suspend/Delete)

**الأولوية:** 🔴 Critical | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ Suspend user functionality
- ✅ Delete user functionality
- ✅ Confirmation dialogs
- ✅ Activity logging

## 📋 المهام

### Task 1: Suspend User Action (2h)

```typescript
export const suspendUser = createSafeAction(
  suspendUserSchema,
  async (input, ctx) => {
    const { userId, reason, duration } = input;
    // Update user status
    // Log admin activity
    // Send notification email to user
    return { success: true };
  },
);
```

### Task 2: Delete User Action (2h)

```typescript
export const deleteUser = createSafeAction(
  deleteUserSchema,
  async (input, ctx) => {
    const { userId, reason, deleteData } = input;
    // Soft delete or hard delete based on deleteData flag
    // Delete associated data if requested
    // Log admin activity
    return { success: true };
  },
);
```

### Task 3: Confirmation Dialogs (2h)

- AlertDialog for suspend confirmation
- AlertDialog for delete confirmation (with data deletion option)
- Toast notifications on success/error

## ✅ Checklist

- [ ] Suspend user works
- [ ] Delete user works
- [ ] Confirmation dialogs prevent accidents
- [ ] Activity logged for audit trail
- [ ] Email notifications sent
