# Day 11: Bulk Operations - AI Implementation Prompts

**Status**: ✅ Complete  
**Date**: 2026-01-10  
**Branch**: `admin-dash`  
**Commit**: `516b981`

## Overview

Day 11 implements bulk operations for user management, allowing administrators to select multiple users and perform actions (suspend, delete) on them simultaneously. This significantly improves efficiency when managing large numbers of users.

## Files Created/Modified

### Type Definitions

- **Modified**: `app/actions/admin/types.ts`
  - Added `bulkSuspendUsersSchema` with validation
  - Added `bulkDeleteUsersSchema` with validation
  - Exported `BulkSuspendUsersInput` and `BulkDeleteUsersInput` types

### Server Actions

- **Modified**: `app/actions/admin/users.ts`
  - Added `bulkSuspendUsers()` - Suspend multiple users at once
  - Added `bulkDeleteUsers()` - Delete multiple users (soft or hard)
  - Both actions use `inArray()` for efficient batch updates

### UI Components

- **Created**: `components/admin/bulk-action-toolbar.tsx`
  - Toolbar that appears when users are selected
  - Shows count of selected users
  - Suspend Selected and Delete Selected buttons
  - Integrated dialogs with progress indicators
  - Clear selection functionality

- **Modified**: `components/admin/users-table.tsx`
  - Added checkbox column for user selection
  - Added select-all checkbox in header
  - Integrated BulkActionToolbar component
  - State management for selected user IDs

## Implementation Details

### Bulk Suspend Schema

```typescript
export const bulkSuspendUsersSchema = z.object({
  userIds: z
    .array(z.string().uuid())
    .min(1, "At least one user must be selected"),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  duration: z.number().positive().optional(), // in days
});
```

**Validation**:

- At least 1 user must be selected
- Reason minimum 10 characters
- Duration optional (indefinite if not provided)

### Bulk Delete Schema

```typescript
export const bulkDeleteUsersSchema = z.object({
  userIds: z
    .array(z.string().uuid())
    .min(1, "At least one user must be selected"),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  deleteData: z.boolean().default(false),
});
```

**Features**:

- Soft delete by default (safe)
- Hard delete option requires explicit checkbox
- Cascading deletion for hard delete mode

### Bulk Suspend Action

```typescript
export const bulkSuspendUsers = createSafeAction(
  bulkSuspendUsersSchema,
  async (input, ctx) => {
    // Verify owner access
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    // Prevent suspending self
    if (userIds.includes(user.id)) {
      throw new Error("Cannot suspend your own account");
    }

    // Calculate suspension end date
    const suspendedUntil = duration
      ? new Date(Date.now() + duration * 24 * 60 * 60 * 1000)
      : null;

    // Batch update using inArray()
    await db
      .update(profiles)
      .set({
        isSuspended: true,
        suspendedAt: new Date(),
        suspendedUntil,
        suspensionReason: reason,
        updatedAt: new Date(),
      })
      .where(inArray(profiles.id, userIds));

    return {
      message: `Successfully suspended ${userIds.length} user(s)`,
      count: userIds.length,
    };
  },
);
```

**Key Features**:

- Single database query for all users (efficient)
- Optional duration support
- Self-protection (cannot suspend own account)
- Returns count of affected users

### Bulk Delete Action

```typescript
export const bulkDeleteUsers = createSafeAction(
  bulkDeleteUsersSchema,
  async (input, ctx) => {
    // Verify owner access
    // Prevent self-deletion

    if (deleteData) {
      // Hard delete: Loop through each user
      for (const userId of userIds) {
        // Get user's accounts
        const userAccounts = await db.query.googleAccounts.findMany({
          where: eq(googleAccounts.profileId, userId),
        });

        const accountIds = userAccounts.map((a) => a.id);

        // Delete locations first (foreign key constraint)
        if (accountIds.length > 0) {
          await db
            .delete(locations)
            .where(inArray(locations.accountId, accountIds));
        }

        // Delete google accounts
        await db
          .delete(googleAccounts)
          .where(eq(googleAccounts.profileId, userId));

        // Delete user profile
        await db.delete(profiles).where(eq(profiles.id, userId));
      }
    } else {
      // Soft delete: Single batch update
      await db
        .update(profiles)
        .set({
          isDeleted: true,
          deletedAt: new Date(),
          deletionReason: reason,
          updatedAt: new Date(),
        })
        .where(inArray(profiles.id, userIds));
    }

    return {
      message: deleteData
        ? `Successfully deleted ${userIds.length} user(s) permanently`
        : `Successfully soft deleted ${userIds.length} user(s)`,
      count: userIds.length,
    };
  },
);
```

**Key Features**:

- Two deletion modes with different strategies
- Hard delete: Sequential (handles foreign keys properly)
- Soft delete: Batch update (single query)
- Proper cascade deletion order

### Bulk Action Toolbar Component

```typescript
interface BulkActionToolbarProps {
  selectedUserIds: string[];
  onClearSelection: () => void;
  onComplete: () => void;
}
```

**Features**:

1. **Visibility**: Only shown when users are selected
2. **Selection Display**: Shows count of selected users
3. **Clear Button**: Deselects all users
4. **Action Buttons**:
   - Suspend Selected (secondary variant)
   - Delete Selected (destructive variant)
5. **Integrated Dialogs**: Same dialogs as single-user actions
6. **Progress Indicators**: Progress bar during processing

**State Management**:

```typescript
const [suspendDialogOpen, setSuspendDialogOpen] = useState(false);
const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
const [isProcessing, setIsProcessing] = useState(false);
const [progress, setProgress] = useState(0);
```

### Users Table Enhancements

**Selection State**:

```typescript
const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

const handleSelectAll = (checked: boolean) => {
  if (checked) {
    setSelectedUserIds(users.map((u) => u.id));
  } else {
    setSelectedUserIds([]);
  }
};

const handleSelectUser = (userId: string, checked: boolean) => {
  if (checked) {
    setSelectedUserIds((prev) => [...prev, userId]);
  } else {
    setSelectedUserIds((prev) => prev.filter((id) => id !== userId));
  }
};
```

**Select-All States**:

- `isAllSelected`: All users on current page selected
- `isSomeSelected`: Some but not all users selected (indeterminate state)

**Table Structure**:

```jsx
<TableHeader>
  <TableRow>
    <TableHead className="w-[50px]">
      <Checkbox
        checked={isAllSelected}
        onCheckedChange={handleSelectAll}
        aria-label="Select all"
      />
    </TableHead>
    {/* ...other columns */}
  </TableRow>
</TableHeader>
```

## UI/UX Design

### Toolbar Appearance

- **Background**: Primary color (stands out)
- **Text**: Primary foreground (high contrast)
- **Position**: Above table, below any filters
- **Layout**: Flexbox with space-between
  - Left: Selection count + Clear button
  - Right: Action buttons

### Progress Feedback

1. **Before Action**: Buttons enabled, no progress
2. **During Action**:
   - Buttons disabled
   - Progress bar shown (0-100%)
   - Loading text displayed
3. **After Action**:
   - Toast notification with result
   - Dialog closes automatically
   - Selection cleared
   - Page refreshed via `router.refresh()`

### Dialogs

- **Same structure** as single-user dialogs
- **Updated text** to indicate multiple users
- **Progress indicator** added during processing
- **Disable inputs** while processing

## Security & Safety

1. **Owner-Only Access**: Both actions verify `isOwnerEmail()`
2. **Self-Protection**: Cannot suspend/delete own account even in bulk
3. **Minimum Reason Length**: 10 characters enforced
4. **Soft Delete Default**: Hard delete requires explicit checkbox
5. **Confirmation Required**: Dialogs prevent accidental bulk actions
6. **Audit Trail**: TODOs for logging each individual user action

## Performance Considerations

### Efficient Database Operations

**Soft Delete** (Fast):

```typescript
// Single query for all users
await db
  .update(profiles)
  .set({ isDeleted: true, ... })
  .where(inArray(profiles.id, userIds));
```

**Hard Delete** (Slower but necessary):

```typescript
// Must loop due to foreign key constraints
for (const userId of userIds) {
  // Delete locations → accounts → profile
}
```

**Why Loop for Hard Delete?**

- Need to fetch each user's accounts to get location IDs
- Foreign key constraints require specific deletion order
- Cannot batch delete across multiple relationships

### Progress Simulation

Currently, progress jumps to 100% when complete. Future enhancement: implement incremental progress updates during hard delete loops.

## Testing Checklist

- ✅ TypeScript compiles (0 errors)
- ✅ All tests pass (106/106)
- ✅ Linting passes
- ⏳ Manual testing:
  - [ ] Select single user works
  - [ ] Select all users works
  - [ ] Select some users works
  - [ ] Clear selection works
  - [ ] Bulk suspend with duration
  - [ ] Bulk suspend indefinite
  - [ ] Bulk soft delete
  - [ ] Bulk hard delete
  - [ ] Cannot suspend self in bulk
  - [ ] Cannot delete self in bulk
  - [ ] Progress indicator shows
  - [ ] Toast notifications appear
  - [ ] Page refreshes after action

## TODOs for Future Enhancement

1. **Activity Logging**: Log each individual user action in bulk operations
2. **Email Notifications**: Notify each affected user
3. **Incremental Progress**: Show real progress during hard delete
4. **Undo Functionality**: Allow reverting recent bulk actions
5. **Partial Failure Handling**: Continue on errors, report failed users
6. **Export Selected**: Add export option for selected users
7. **Bulk Reactivate**: Add bulk reactivation for suspended users
8. **Server-Side Selection**: Remember selections across pages
9. **Async Processing**: Queue bulk operations for very large selections
10. **Optimistic Updates**: Update UI immediately, revert on error

## Architectural Notes

### Why Not Async Job Queue?

For small to medium selections (< 100 users), synchronous processing is acceptable:

- **Pros**: Immediate feedback, simpler code, no job monitoring needed
- **Cons**: Can timeout for very large selections

For production at scale, consider:

```typescript
// Queue bulk operation as Inngest job
await inngest.send({
  name: "admin/bulk-suspend-users",
  data: { userIds, reason, duration, adminId: user.id },
});
```

### Why Single Toolbar vs Multiple Toolbars?

Design decision: Single shared toolbar for all bulk actions

- **Simplicity**: One component, one state
- **Consistency**: Same UX for all bulk operations
- **Extensibility**: Easy to add new bulk actions

Alternative: Separate toolbar for each table (users, locations, reviews)

## Git Commit

```bash
git add -A
git commit -m "feat(admin): Complete Day 11 - Bulk Operations"
git push origin admin-dash
```

**Commit hash**: `516b981`

## Next Steps (Day 12)

**Focus**: Export to CSV/Excel

- Export all users to CSV
- Export selected users to CSV
- Export to Excel format
- Customizable column selection
- Include related data (accounts, locations)
- Schedule recurring exports

---

**Week 2 Progress**: 11/14 days complete (79%)
**User Management Module**: Almost complete (Days 8-13)
