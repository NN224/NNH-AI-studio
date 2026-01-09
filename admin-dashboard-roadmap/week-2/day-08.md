# 📅 Day 8: Users List Page + Server Actions

**الأولوية:** 🔴 Critical | **المدة:** 6-8 ساعات

## 🎯 الأهداف

- ✅ Users list page with pagination
- ✅ Server actions for user management
- ✅ Search and filter functionality
- ✅ User status badges

## 📋 المهام

### Task 1: Create User Management Actions (2h)

**File:** `app/actions/admin/users.ts`

```typescript
"use server";

import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { isOwnerEmail } from "@/lib/config/owner";
import { listUsersSchema, suspendUserSchema } from "./types";
import { desc, like, or, eq } from "drizzle-orm";

export const listUsers = createSafeAction(
  listUsersSchema,
  async (input, ctx) => {
    const { user } = ctx;
    if (!isOwnerEmail(user.email)) throw new Error("Unauthorized");

    const { page, limit, search, status } = input;
    const offset = (page - 1) * limit;

    let query = db.select().from(profiles);

    if (search) {
      query = query.where(
        or(
          like(profiles.email, `%${search}%`),
          like(profiles.name, `%${search}%`),
        ),
      );
    }

    const users = await query
      .orderBy(desc(profiles.createdAt))
      .limit(limit)
      .offset(offset);

    const totalResult = await db.select({ count: count() }).from(profiles);
    const total = totalResult[0]?.count || 0;

    return { users, total, page, limit };
  },
);
```

### Task 2: Users List Page (2h)

**File:** `app/(dashboard)/dashboard/admin/users/page.tsx`

```typescript
import { UsersTable } from "@/components/admin/users-table";
import { listUsers } from "@/app/actions/admin/users";

export default async function UsersPage({ searchParams }: any) {
  const page = Number(searchParams.page) || 1;
  const search = searchParams.search || "";

  const result = await listUsers({ page, limit: 20, search });

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold">Users Management</h1>
      <UsersTable
        users={result.data?.users || []}
        total={result.data?.total || 0}
        page={page}
      />
    </div>
  );
}
```

### Task 3: Users Table Component (2h)

**File:** `components/admin/users-table.tsx`

- Table with columns: Name, Email, Created, Status, Actions
- Pagination controls
- Search input
- Action buttons (View, Suspend, Delete)

## ✅ Checklist

- [ ] listUsers action working
- [ ] Users table displays correctly
- [ ] Pagination working
- [ ] Search functionality
- [ ] No TypeScript errors
