# NNH AI Studio - AI Agent Instructions

**Project:** NNH AI Studio - Local SEO SaaS Platform
**Architecture:** Next.js 14 + Safe Action Factory Pattern
**Last Updated:** December 26, 2025

---

## 🎯 CRITICAL RULES - MUST FOLLOW

### 1. **Server Actions: ALWAYS Use Safe Action Factory**

**✅ CORRECT - Use Safe Action Factory:**
```typescript
// app/actions/example.ts
"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { eq, and } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, locations } from "@/lib/db/schema";

// 1. Define Zod schema
const updateLocationSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  name: z.string().min(1, "Name is required"),
  address: z.string().optional(),
});

// 2. Create Safe Action with ownership verification
export const updateLocation = createSafeAction(
  "updateLocation",
  updateLocationSchema,
  async (input, user) => {
    // ✅ User is automatically authenticated
    // ✅ Input is automatically validated

    // Verify ownership in single query with and()
    const location = await db
      .select()
      .from(locations)
      .where(
        and(
          eq(locations.id, input.locationId),
          eq(locations.userId, user.id) // ✅ Database-level ownership check
        )
      )
      .limit(1);

    if (location.length === 0) {
      throw new Error("Location not found or unauthorized");
    }

    // Perform the update
    await db
      .update(locations)
      .set({ name: input.name, address: input.address })
      .where(eq(locations.id, input.locationId));

    return { locationId: input.locationId };
  }
);

// 3. Create legacy wrapper for backward compatibility
export async function updateLocationAction(
  locationId: string,
  name: string,
  address?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    await updateLocation({ locationId, name, address });
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update location",
    };
  }
}
```

**❌ WRONG - Never do this:**
```typescript
// ❌ DON'T: Manual auth checks
export async function updateLocationAction(locationId: string, name: string) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser(); // ❌ Manual
  if (!user) return { success: false, error: "Not authenticated" }; // ❌ Manual

  // ❌ DON'T: Weak validation
  if (!name || typeof name !== 'string') { // ❌ Manual validation
    return { success: false, error: "Invalid name" };
  }

  // ❌ DON'T: Separate ownership queries
  const location = await db.select().from(locations).where(eq(locations.id, locationId));
  if (location[0].userId !== user.id) { // ❌ Manual check after query
    return { success: false, error: "Unauthorized" };
  }

  // ❌ DON'T: Using "any" type
  const data: any = { name }; // ❌ No type safety
}
```

---

### 2. **Client Components: ALWAYS Use useServerAction Hook**

**✅ CORRECT - Use useServerAction:**
```typescript
"use client";

import { updateLocation } from "@/app/actions/example";
import { useServerAction } from "@/hooks/use-server-action";
import { Button } from "@/components/ui/button";

export function UpdateLocationForm({ locationId }: { locationId: string }) {
  // ✅ Zero-boilerplate hook usage
  const { execute, isPending, error } = useServerAction(updateLocation, {
    successMessage: "Location updated!",
    showErrorToast: true,
    onSuccess: (data) => {
      console.log("Updated:", data.locationId);
    },
  });

  const handleSubmit = (formData: FormData) => {
    execute({
      locationId,
      name: formData.get("name") as string,
      address: formData.get("address") as string,
    });
  };

  return (
    <form action={handleSubmit}>
      <input name="name" />
      <input name="address" />
      <Button type="submit" disabled={isPending}>
        {isPending ? "Updating..." : "Update"}
      </Button>
      {error && <p className="text-red-500">{error}</p>}
    </form>
  );
}
```

**❌ WRONG - Never do this:**
```typescript
"use client";

import { updateLocationAction } from "@/app/actions/example";

export function UpdateLocationForm({ locationId }: { locationId: string }) {
  // ❌ DON'T: Manual state management
  const [isPending, setIsPending] = useState(false); // ❌ Manual
  const [error, setError] = useState<string | null>(null); // ❌ Manual

  const handleSubmit = async (formData: FormData) => {
    setIsPending(true); // ❌ Manual loading
    setError(null); // ❌ Manual error reset

    try {
      const result = await updateLocationAction(
        locationId,
        formData.get("name") as string
      );

      if (!result.success) { // ❌ Manual error check
        setError(result.error);
        toast.error(result.error); // ❌ Manual toast
      } else {
        toast.success("Updated!"); // ❌ Manual toast
      }
    } catch (err) { // ❌ Manual try/catch
      setError("Failed");
    } finally {
      setIsPending(false); // ❌ Manual loading
    }
  };

  // ❌ Result: 20+ lines of boilerplate
}
```

---

### 3. **Ownership Verification: Database-Level with and()**

**✅ CORRECT - Single query with and():**
```typescript
// User → GoogleAccount → Location → Resource (4-level chain)
export const updateResource = createSafeAction(
  "updateResource",
  schema,
  async (input, user) => {
    // Step 1: Get Google account
    const googleAccount = await db
      .select({ id: googleAccounts.id })
      .from(googleAccounts)
      .where(eq(googleAccounts.profileId, user.id))
      .limit(1);

    if (googleAccount.length === 0) {
      throw new Error("No Google account connected");
    }

    // Step 2: Verify ownership in single query with and()
    const resource = await db
      .select()
      .from(resources)
      .where(
        and(
          eq(resources.id, input.resourceId),
          eq(resources.accountId, googleAccount[0].id) // ✅ Database-level check
        )
      )
      .limit(1);

    if (resource.length === 0) {
      throw new Error("Resource not found or unauthorized");
    }

    // Proceed with operation
    return { success: true };
  }
);
```

**❌ WRONG - Separate queries and manual checks:**
```typescript
// ❌ DON'T: Multiple queries and manual checks
const resource = await db
  .select()
  .from(resources)
  .where(eq(resources.id, input.resourceId));

if (resource.length === 0) {
  throw new Error("Not found");
}

// ❌ Manual ownership check after query
if (resource[0].accountId !== googleAccount[0].id) {
  throw new Error("Unauthorized");
}
```

---

### 4. **Enhanced Logging: Structured Console Output**

**✅ CORRECT - Structured logging:**
```typescript
export const updateLocation = createSafeAction(
  "updateLocation",
  schema,
  async (input, user) => {
    const startTime = Date.now();

    // ✅ Start log with full context
    console.log("\n✏️ [Update Location] Starting", {
      timestamp: new Date().toISOString(),
      userId: user.id,
      userEmail: user.email,
      locationId: input.locationId,
      changes: Object.keys(input),
    });

    try {
      // ... operation ...

      const duration = Date.now() - startTime;

      // ✅ Success log with metrics
      console.log("✅ [Update Location] Success", {
        userId: user.id,
        locationId: input.locationId,
        duration: `${duration}ms`,
      });

      return { locationId: input.locationId };
    } catch (error) {
      const duration = Date.now() - startTime;

      // ✅ Error log with full context and stack trace
      console.error("❌ [Update Location] Failed", {
        timestamp: new Date().toISOString(),
        userId: user.id,
        locationId: input.locationId,
        duration: `${duration}ms`,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });

      throw error;
    }
  }
);
```

**❌ WRONG - Basic console.log:**
```typescript
// ❌ DON'T: Simple console.log
console.log("Updating location...");

// ❌ DON'T: No context
console.error(error);

// ❌ DON'T: No metrics
console.log("Done");
```

---

### 5. **Type Safety: 100% - No "any" Types**

**✅ CORRECT - Full type inference:**
```typescript
// Schema provides automatic type inference
const schema = z.object({
  locationId: z.string().uuid(),
  name: z.string().min(1),
  rating: z.number().min(1).max(5).optional(),
});

export const updateLocation = createSafeAction(
  "updateLocation",
  schema,
  async (input, user) => {
    // ✅ input is fully typed from schema
    const name: string = input.name; // ✅ No "any"
    const rating: number | undefined = input.rating; // ✅ Correct type

    return { locationId: input.locationId, name: input.name };
  }
);

// Client usage
const { execute, result } = useServerAction(updateLocation);

// ✅ Full autocomplete
const locationId: string = result?.data?.locationId; // ✅ Typed
```

**❌ WRONG - Any types:**
```typescript
// ❌ DON'T: Using "any"
const data: any = formData.get("name"); // ❌ No type safety

// ❌ DON'T: Weak validation
if (!data) { // ❌ Runtime check only
  return { error: "Invalid" };
}

// ❌ DON'T: Casting without validation
const name = formData.get("name") as string; // ❌ Unsafe cast
```

---

## 📋 Checklist for Every New Action

When creating a new server action, follow this checklist:

- [ ] **1. Create Zod schema** with precise validation
- [ ] **2. Use `createSafeAction`** (not manual auth)
- [ ] **3. Verify ownership** with `and()` in single query
- [ ] **4. Add enhanced logging** (start, success, error with context)
- [ ] **5. Return typed data** (no "any" types)
- [ ] **6. Create legacy wrapper** for backward compatibility
- [ ] **7. Use `useServerAction`** in client components
- [ ] **8. Remove manual state** (isPending, error, etc.)
- [ ] **9. Test type inference** (autocomplete should work)
- [ ] **10. Check terminal logs** (structured output)

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────┐
│           Client Component                      │
│  ┌──────────────────────────────────────────┐  │
│  │  useServerAction(action, options)        │  │
│  │  - execute(input)                        │  │
│  │  - isPending (auto)                      │  │
│  │  - error (auto)                          │  │
│  │  - result (typed)                        │  │
│  └──────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│         Safe Action Factory                     │
│  ┌──────────────────────────────────────────┐  │
│  │  createSafeAction(name, schema, handler) │  │
│  │  1. Authenticate user (auto)             │  │
│  │  2. Validate input (Zod)                 │  │
│  │  3. Call handler(input, user)            │  │
│  │  4. Return ActionState<T>                │  │
│  └──────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│         Action Handler                          │
│  ┌──────────────────────────────────────────┐  │
│  │  async (input, user) => {                │  │
│  │    1. Verify ownership (and() query)     │  │
│  │    2. Perform operation                  │  │
│  │    3. Log success/error                  │  │
│  │    4. Return typed data                  │  │
│  │  }                                       │  │
│  └──────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
```

---

## 📁 File Structure

```
app/
├── actions/
│   ├── auth.ts              # ✅ Migrated (Phase 1)
│   ├── sync.ts              # ✅ Migrated (Phase 1)
│   ├── location-settings.ts # ✅ Migrated (Phase 1)
│   ├── locations.ts         # ✅ Migrated (Phase 2)
│   ├── attributes.ts        # ✅ Migrated (Phase 3)
│   ├── ai-description.ts    # ✅ Migrated (Phase 4)
│   ├── ai-reply.ts          # ✅ Migrated (Phase 5)
│   └── reviews.ts           # ✅ Migrated (Phase 6 & 7)

lib/
├── safe-action.ts           # Safe Action Factory
└── db/
    └── schema.ts            # Database schema

hooks/
└── use-server-action.ts     # Client hook

components/
├── auth/
│   ├── login-form.tsx       # ✅ Uses useServerAction
│   └── signup-form.tsx      # ✅ Uses useServerAction
├── locations/
│   ├── attributes-editor.tsx        # ✅ Uses useServerAction
│   └── ai-description-generator.tsx # ✅ Uses useServerAction
└── reviews/
    └── ai-reply-dialog.tsx  # ✅ Uses useServerAction (2 hooks)
```

---

## 🚫 Common Mistakes to Avoid

### ❌ NEVER:
1. Use `createClient()` from `@/lib/supabase/server` in actions (use `createSafeAction`)
2. Use `useState` for `isPending` or `error` in client (use `useServerAction`)
3. Use `try/catch` manually in client (use `useServerAction` with `onError`)
4. Use "any" type anywhere
5. Validate manually in actions (use Zod schema)
6. Check ownership after query (use `and()` in query)
7. Use `console.log("Done")` (use structured logging)
8. Create new patterns (follow Safe Action Factory)

### ✅ ALWAYS:
1. Use `createSafeAction` for all mutations
2. Use `useServerAction` in all client components
3. Define Zod schema for all inputs
4. Verify ownership with `and()` in single query
5. Add enhanced logging (start, success, error)
6. Return typed data (no "any")
7. Create legacy wrappers for backward compatibility
8. Follow the established pattern

---

## 🎯 Examples by Use Case

### Authentication Actions
See: `app/actions/auth.ts` (Phase 1)
- ✅ login, signup, logout with Safe Action

### Sync Actions (Inngest)
See: `app/actions/sync.ts` (Phase 1)
- ✅ Thin wrappers that trigger Inngest events

### CRUD Actions
See: `app/actions/locations.ts` (Phase 2)
- ✅ Update with ownership verification

### Complex Validation
See: `app/actions/attributes.ts` (Phase 3)
- ✅ Zod refine() for 4 value types (BOOL, ENUM, REPEATED_ENUM, URL)

### AI Integration
See: `app/actions/ai-description.ts` (Phase 4)
- ✅ AI generation with ownership check

### Google API Integration
See: `app/actions/reviews.ts` (Phase 6 & 7)
- ✅ Token refresh, rate limiting, pagination

---

## 📊 Migration Status: 100% Complete

- ✅ **20 server actions** migrated
- ✅ **9 client components** updated
- ✅ **100% type safety** achieved
- ✅ **Full ownership verification** on all mutations
- ✅ **0 breaking changes**

---

## 🆘 When in Doubt

**Ask yourself:**
1. Am I using `createSafeAction`? → If NO, STOP and refactor
2. Am I using `useServerAction`? → If NO, STOP and refactor
3. Am I verifying ownership with `and()`? → If NO, add it
4. Am I using "any" type? → If YES, remove it
5. Am I adding manual state? → If YES, use hook instead

**Golden Rule:**
> Follow the existing migrated files EXACTLY. Don't create new patterns.

---

**Last Updated:** December 26, 2025
**Status:** ✅ All systems migrated to Safe Action Factory pattern
