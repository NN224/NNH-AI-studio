# Day 10: User Actions (Suspend/Delete/Reactivate) - AI Implementation Prompts

**Status**: ✅ Complete  
**Date**: 2025-01-XX  
**Branch**: `admin-dash`  
**Commit**: `cbd8840`

## Overview

Day 10 completes the Users Management module by implementing user action capabilities: suspend, reactivate, and delete users. This includes database schema updates, server actions, and interactive dialogs with proper validation.

## Files Created/Modified

### Database Schema

- **Modified**: `lib/db/schema.ts`
  - Added 7 new columns to profiles table:
    - `isSuspended` (boolean)
    - `suspendedAt` (timestamp)
    - `suspendedUntil` (timestamp, optional)
    - `suspensionReason` (text)
    - `isDeleted` (boolean)
    - `deletedAt` (timestamp)
    - `deletionReason` (text)

### Migrations

- **Created**: `drizzle/0029_add_user_suspension_deletion_fields.sql`
  - Adds all suspension/deletion columns to profiles table
  - Applied to production database
- **Updated**: `drizzle/meta/0029_snapshot.json` and `drizzle/meta/_journal.json`

### Server Actions

- **Modified**: `app/actions/admin/users.ts`
  - Added `suspendUser()` - Suspend user account with optional duration
  - Added `reactivateUser()` - Restore suspended account
  - Added `deleteUser()` - Soft or hard delete user account
  - Added `inArray` import from drizzle-orm

### Dialog Components

- **Created**: `components/admin/suspend-user-dialog.tsx`
  - AlertDialog for suspending users
  - Reason textarea (min 10 characters required)
  - Optional duration input (in days)
  - Toast notifications on success/error
- **Created**: `components/admin/delete-user-dialog.tsx`
  - AlertDialog for deleting users
  - Reason textarea (min 10 characters required)
  - Checkbox for hard delete vs soft delete
  - Warning about data deletion consequences
- **Created**: `components/admin/reactivate-user-dialog.tsx`
  - Simple confirmation dialog
  - No additional input required

### User Interface

- **Modified**: `components/admin/users-table.tsx`
  - Added state management for dialog open/close
  - Updated User type to include `isSuspended` and `isDeleted`
  - Updated `getUserStatus()` to check actual fields
  - Wired up all three dialogs with proper props
  - Conditional menu items based on user status
  - Added UserCheck icon for reactivate action

- **Modified**: `app/(dashboard)/dashboard/admin/users/[id]/page.tsx`
  - Added `getStatusBadge()` function
  - Dynamic badge display (Active/Suspended/Deleted)
  - Proper styling for each status

## Implementation Details

### Server Action Patterns

#### Suspend User Action

```typescript
export const suspendUser = createSafeAction(
  z.object({
    userId: z.string().uuid(),
    reason: z.string().min(10),
    duration: z.number().positive().optional(),
  }),
  async (input, ctx) => {
    // Verify owner access
    // Prevent self-suspension
    // Calculate suspension end date if duration provided
    // Update database with suspension fields
    // TODO: Log admin activity
    // TODO: Send email notification
    return { message: "User suspended successfully" };
  },
);
```

**Features**:

- Optional duration in days (indefinite if not provided)
- Prevents owner from suspending themselves
- Returns success message
- TODOs for activity logging and email notifications

#### Reactivate User Action

```typescript
export const reactivateUser = createSafeAction(
  z.object({
    userId: z.string().uuid(),
  }),
  async (input, ctx) => {
    // Verify owner access
    // Clear all suspension fields
    // TODO: Log admin activity
    return { message: "User reactivated successfully" };
  },
);
```

**Features**:

- Simple reactivation (clears all suspension data)
- No additional inputs required
- TODOs for activity logging

#### Delete User Action

```typescript
export const deleteUser = createSafeAction(
  z.object({
    userId: z.string().uuid(),
    reason: z.string().min(10),
    deleteData: z.boolean(),
  }),
  async (input, ctx) => {
    // Verify owner access
    // Prevent self-deletion

    if (deleteData) {
      // Hard delete: Remove all associated data
      // Delete locations (foreign key constraint)
      // Delete Google accounts
      // Delete user profile
    } else {
      // Soft delete: Mark as deleted
      // Set isDeleted, deletedAt, deletionReason
    }

    // TODO: Log admin activity
    return {
      message: deleteData ? "User permanently deleted" : "User soft deleted",
    };
  },
);
```

**Features**:

- Two deletion modes: soft delete (reversible) and hard delete (permanent)
- Hard delete cascades through locations → accounts → profile
- Soft delete preserves all data for potential recovery
- Prevents owner from deleting themselves

### Dialog Component Patterns

All three dialogs follow consistent patterns:

1. **Props interface**: `{ user: { id, email }, open, onOpenChange }`
2. **Local state**: Loading state, form inputs
3. **Validation**: Client-side validation before submit
4. **Error handling**: Try-catch with toast notifications
5. **Success handling**: Toast message + `window.location.reload()` to refresh

### Status Badge Logic

```typescript
const getUserStatus = (user: User): "active" | "suspended" | "deleted" => {
  if (user.isDeleted) return "deleted";
  if (user.isSuspended) return "suspended";
  return "active";
};
```

Priority: Deleted > Suspended > Active

### Conditional Menu Items

```typescript
{status === "active" && (
  <DropdownMenuItem onClick={() => setSuspendDialogOpen(true)}>
    Suspend User
  </DropdownMenuItem>
)}
{status === "suspended" && (
  <DropdownMenuItem onClick={() => setReactivateDialogOpen(true)}>
    Reactivate User
  </DropdownMenuItem>
)}
{status !== "deleted" && (
  <DropdownMenuItem onClick={() => setDeleteDialogOpen(true)}>
    Delete User
  </DropdownMenuItem>
)}
```

## Security Considerations

1. **Owner-only access**: All actions require `isOwnerEmail()` check
2. **Self-modification prevention**: Users cannot suspend/delete themselves
3. **Minimum reason length**: 10 characters required for audit trail
4. **Soft delete default**: Hard delete requires explicit checkbox
5. **Cascading delete**: Properly handles foreign key constraints

## TODOs for Future Enhancement

1. **Activity Logging**: Log all admin actions to audit table
2. **Email Notifications**: Notify users when their account is suspended/deleted
3. **Bulk Actions**: Add ability to suspend/delete multiple users
4. **Suspension Expiry**: Background job to auto-reactivate expired suspensions
5. **Data Export**: Allow users to export their data before deletion (GDPR)
6. **Undo Functionality**: Add ability to undo recent admin actions

## Testing Checklist

- ✅ TypeScript compiles (0 errors)
- ✅ All tests pass (106/106)
- ✅ Linting passes (prettier + eslint)
- ⏳ Manual testing in browser (pending)
- ⏳ Test suspend action with duration
- ⏳ Test suspend action without duration
- ⏳ Test reactivate action
- ⏳ Test soft delete action
- ⏳ Test hard delete action
- ⏳ Verify status badges update correctly
- ⏳ Verify menu items show/hide based on status
- ⏳ Test self-modification prevention

## Database Migration

```bash
# Migration generated
npm run db:generate

# Migration applied
npm run db:push
```

**Migration file**: `0029_add_user_suspension_deletion_fields.sql`

## Architectural Notes

### Why separate dialogs?

Each action has different inputs and UX requirements:

- **Suspend**: Requires reason + optional duration
- **Delete**: Requires reason + soft/hard choice
- **Reactivate**: Simple confirmation only

### Why window.location.reload()?

Server actions don't automatically trigger client re-renders. Using `reload()` ensures the UI reflects the new state. Future optimization: use optimistic updates with SWR/React Query.

### Why soft delete by default?

Safety first. Soft delete is reversible and allows data recovery. Hard delete requires explicit user action (checkbox) and shows a warning.

## Git Commit

```bash
git add -A
git commit -m "feat(admin): Complete Day 10 - User Actions (Suspend/Delete/Reactivate)"
git push origin admin-dash
```

**Commit hash**: `cbd8840`

## Next Steps (Day 11)

**Focus**: Locations Management

- List all locations across all users
- Filter by status, business, location
- View location details and metrics
- Location actions (feature/disable)
- Google My Business sync status

---

**Week 2 Progress**: 10/14 days complete (71%)
**Users Module**: ✅ Complete (Days 8-10)
