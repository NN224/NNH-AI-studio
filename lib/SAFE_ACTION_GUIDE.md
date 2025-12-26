# Safe Action Factory - Architecture Guide

## Overview

The Safe Action Factory provides a **production-grade, type-safe wrapper** for all Server Actions in NNH AI Studio. It enforces consistent patterns for authentication, validation, and error handling across the entire application.

## Why Use This Pattern?

### ❌ Problems with Manual Server Actions

```typescript
// Manual approach - AVOID THIS
export async function updateProfile(name: string) {
  try {
    // Problem 1: Repetitive auth checks in every action
    const supabase = createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return { success: false, error: "Unauthorized" };

    // Problem 2: Manual validation - prone to errors
    if (!name || name.length < 1) {
      return { success: false, error: "Name required" };
    }

    // Problem 3: Inconsistent return types
    const result = await db.update(...);
    return { success: true, data: result }; // What shape is `data`?

  } catch (error) {
    // Problem 4: Inconsistent error handling
    return { success: false, error: "Something went wrong" };
  }
}
```

### ✅ Benefits of Safe Action Factory

- **Automatic Authentication**: Every action checks user session automatically
- **Type-Safe Validation**: Zod schemas ensure runtime + compile-time safety
- **Standardized Returns**: Predictable `ActionState<T>` for all actions
- **Better DX**: Full TypeScript inference on client-side
- **Less Boilerplate**: Write only business logic, not auth/validation code
- **Centralized Error Handling**: Database errors, Zod errors, all handled consistently

---

## Quick Start

### 1. Import the Factory

```typescript
import { createSafeAction } from "@/lib/safe-action";
import { z } from "zod";
```

### 2. Define Input Schema

```typescript
const updateProfileSchema = z.object({
  name: z.string().min(1, "Name is required").max(50),
  email: z.string().email("Invalid email"),
});
```

### 3. Create Action

```typescript
export const updateProfile = createSafeAction(
  updateProfileSchema,
  async (input, user) => {
    // `input` is validated and typed
    // `user` is authenticated Supabase user

    await db.update(profiles)
      .set({ name: input.name, email: input.email })
      .where(eq(profiles.userId, user.id));

    return { name: input.name, email: input.email };
  }
);
```

### 4. Use in Client Component

```tsx
"use client";
import { updateProfile } from "@/app/actions/profile";
import { toast } from "sonner";

export function ProfileForm() {
  const handleSubmit = async (formData: FormData) => {
    const result = await updateProfile({
      name: formData.get("name") as string,
      email: formData.get("email") as string,
    });

    if (result.success) {
      // ✅ TypeScript knows `result.data.name` exists!
      toast.success(`Profile updated: ${result.data.name}`);
    } else {
      // ✅ Standardized error handling
      toast.error(result.error);

      // ✅ Field-specific errors
      if (result.fieldErrors?.name) {
        console.log(result.fieldErrors.name[0]);
      }
    }
  };

  return <form onSubmit={handleSubmit}>...</form>;
}
```

---

## Advanced Patterns

### Pattern 1: Complex Validation with Refinements

```typescript
const createBusinessSchema = z
  .object({
    name: z.string().min(1),
    email: z.string().email(),
    phone: z.string().regex(/^\d{10}$/),
    tier: z.enum(["free", "pro", "enterprise"]),
  })
  .refine(
    (data) => {
      // Custom validation: Enterprise tier requires phone verification
      if (data.tier === "enterprise") {
        return data.phone.startsWith("1");
      }
      return true;
    },
    {
      message: "Enterprise tier requires US phone number",
      path: ["phone"],
    }
  );

export const createBusiness = createSafeAction(
  createBusinessSchema,
  async (input, user) => {
    // Input is fully validated with custom rules
    const business = await db.insert(businesses).values({
      ...input,
      ownerId: user.id,
    }).returning();

    return business[0];
  }
);
```

### Pattern 2: Ownership Verification

```typescript
const deleteLocationSchema = z.object({
  locationId: z.string().uuid(),
});

export const deleteLocation = createSafeAction(
  deleteLocationSchema,
  async (input, user) => {
    // Verify the user owns this location
    const location = await db
      .select({ accountId: locations.accountId })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (location.length === 0) {
      throw new Error("Location not found");
    }

    // Additional ownership check
    const account = await db
      .select({ profileId: googleAccounts.profileId })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, location[0].accountId))
      .limit(1);

    if (account[0].profileId !== user.id) {
      throw new Error("You don't have permission to delete this location");
    }

    // Delete
    await db.delete(locations).where(eq(locations.id, input.locationId));

    return { deletedId: input.locationId };
  }
);
```

### Pattern 3: Batch Operations

```typescript
const batchDeleteSchema = z.object({
  locationIds: z.array(z.string().uuid()).min(1).max(50),
});

export const batchDeleteLocations = createSafeAction(
  batchDeleteSchema,
  async (input, user) => {
    let deletedCount = 0;

    for (const locationId of input.locationIds) {
      try {
        await db.delete(locations).where(eq(locations.id, locationId));
        deletedCount++;
      } catch (error) {
        console.error(`Failed to delete location ${locationId}:`, error);
        // Continue with other deletions
      }
    }

    revalidatePath("/dashboard/locations");

    return {
      deletedCount,
      totalRequested: input.locationIds.length,
      failedCount: input.locationIds.length - deletedCount,
    };
  }
);
```

### Pattern 4: File Upload with Validation

```typescript
const uploadLogoSchema = z.object({
  locationId: z.string().uuid(),
  file: z.object({
    name: z.string(),
    size: z.number().max(5 * 1024 * 1024, "File must be less than 5MB"),
    type: z.enum(["image/png", "image/jpeg", "image/webp"]),
  }),
});

export const uploadLocationLogo = createSafeAction(
  uploadLogoSchema,
  async (input, user) => {
    // Upload to storage (Supabase Storage, S3, etc.)
    const fileUrl = await uploadToStorage(input.file);

    // Update location
    await db
      .update(locations)
      .set({ logoUrl: fileUrl })
      .where(eq(locations.id, input.locationId));

    return { logoUrl: fileUrl };
  }
);
```

### Pattern 5: Public Actions (No Auth Required)

```typescript
import { createPublicAction } from "@/lib/safe-action";

const subscribeNewsletterSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const subscribeNewsletter = createPublicAction(
  subscribeNewsletterSchema,
  async (input) => {
    // No `user` parameter - this is a public action
    await db.insert(newsletterSubscribers).values({
      email: input.email,
      subscribedAt: new Date(),
    });

    return { subscribed: true };
  }
);
```

---

## Error Handling Reference

### Standard Error Codes

The Safe Action Factory automatically maps database errors to user-friendly messages:

| Database Code | User-Friendly Message |
|---------------|----------------------|
| `23505` | "This record already exists." |
| `23503` | "Cannot delete - this record is referenced by other data." |
| `23502` | "Required field is missing." |
| `42P01` | "Database table not found." |

### Custom Error Handling

```typescript
export const criticalOperation = createSafeAction(
  operationSchema,
  async (input, user) => {
    try {
      const result = await performDangerousOperation(input);
      return result;
    } catch (error) {
      // Custom error handling for specific cases
      if (error.code === "PAYMENT_REQUIRED") {
        throw new Error("Please upgrade your plan to perform this action");
      }
      throw error; // Let Safe Action handle other errors
    }
  }
);
```

---

## Migration Guide

### Migrating Existing Actions

**Before:**
```typescript
export async function updateLocation(locationId: string, name: string) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { success: false, error: "Unauthorized" };

    if (!name) return { success: false, error: "Name required" };

    const result = await db.update(locations)...;
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: "Failed" };
  }
}
```

**After:**
```typescript
const updateLocationSchema = z.object({
  locationId: z.string().uuid(),
  name: z.string().min(1),
});

export const updateLocation = createSafeAction(
  updateLocationSchema,
  async (input, user) => {
    const result = await db.update(locations)
      .set({ locationName: input.name })
      .where(eq(locations.id, input.locationId))
      .returning();

    return result[0];
  }
);
```

---

## Best Practices

### ✅ DO

- **Define schemas outside actions** for reusability
- **Return structured data** (not just `{ success: true }`)
- **Use Zod transforms** for data normalization (`.trim()`, `.toLowerCase()`)
- **Throw errors for business logic failures** (Safe Action will catch them)
- **Revalidate paths** after mutations
- **Use descriptive schema validation messages**

### ❌ DON'T

- Don't return inconsistent shapes from actions
- Don't manually check authentication (Safe Action does it)
- Don't use generic error messages ("Something went wrong")
- Don't skip input validation "because the UI validates it"
- Don't forget to export actions with `export const`

---

## TypeScript Tips

### Type Inference

```typescript
// ✅ TypeScript infers the return type automatically
export const getProfile = createSafeAction(
  z.object({ userId: z.string() }),
  async (input, user) => {
    return {
      id: user.id,
      name: "John",
      age: 30,
    };
  }
);

// Client-side usage
const result = await getProfile({ userId: "123" });
if (result.success) {
  result.data.name; // ✅ TypeScript knows this is a string
  result.data.age;  // ✅ TypeScript knows this is a number
}
```

### Extracting Types

```typescript
import { z } from "zod";

const updateProfileSchema = z.object({
  name: z.string(),
  email: z.string().email(),
});

// Extract TypeScript type from Zod schema
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

// Use in other parts of the app
function validateProfile(data: UpdateProfileInput) {
  // ...
}
```

---

## Testing Server Actions

```typescript
import { updateProfile } from "@/app/actions/profile";

describe("updateProfile", () => {
  it("should update profile successfully", async () => {
    const result = await updateProfile({
      name: "John Doe",
      email: "john@example.com",
    });

    expect(result.success).toBe(true);
    expect(result.data?.name).toBe("John Doe");
  });

  it("should return validation errors", async () => {
    const result = await updateProfile({
      name: "",
      email: "invalid-email",
    });

    expect(result.success).toBe(false);
    expect(result.fieldErrors?.name).toBeDefined();
    expect(result.fieldErrors?.email).toBeDefined();
  });
});
```

---

## Next Steps

1. **Audit existing actions**: Identify actions that need migration
2. **Create schemas**: Define Zod schemas for all inputs
3. **Refactor incrementally**: Migrate one file at a time
4. **Update client code**: Use the standardized `ActionState<T>` pattern
5. **Add tests**: Write unit tests for critical actions

---

## Support

For questions or issues with the Safe Action Factory:
- Review examples in `app/actions/business-profile-example.ts`
- Check the implementation in `lib/safe-action.ts`
- Consult with the Lead Architect

**Happy coding!** 🚀
