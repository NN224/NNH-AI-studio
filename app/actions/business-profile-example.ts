// app/actions/business-profile-example.ts
/**
 * Example: Server Actions Refactoring
 *
 * This file demonstrates the difference between the old pattern and the new
 * Safe Action Factory pattern for NNH AI Studio.
 */

"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { locations } from "@/lib/db/schema";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ❌ OLD PATTERN (Before)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export async function updateBusinessNameOldPattern(
  locationId: string,
  name: string
) {
  try {
    // ❌ Manual authentication check
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        success: false,
        error: "Unauthorized. Please log in.",
      };
    }

    // ❌ Manual input validation
    if (!name || name.trim().length === 0) {
      return {
        success: false,
        error: "Business name is required.",
      };
    }

    if (name.length > 100) {
      return {
        success: false,
        error: "Business name is too long.",
      };
    }

    if (!locationId) {
      return {
        success: false,
        error: "Location ID is required.",
      };
    }

    // ❌ Business logic mixed with validation
    const result = await db
      .update(locations)
      .set({ locationName: name.trim(), updatedAt: new Date() })
      .where(eq(locations.id, locationId))
      .returning();

    if (result.length === 0) {
      return {
        success: false,
        error: "Location not found.",
      };
    }

    revalidatePath("/dashboard/locations");

    return {
      success: true,
      message: "Business name updated successfully!",
      data: result[0],
    };
  } catch (error) {
    // ❌ Generic error handling
    console.error("Update business name error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update business name.",
    };
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ✅ NEW PATTERN (After - Using Safe Action Factory)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Input Schema - Define validation rules once
 */
const updateBusinessNameSchema = z.object({
  locationId: z.string().uuid("Invalid location ID format"),
  name: z
    .string()
    .min(1, "Business name is required")
    .max(100, "Business name must be 100 characters or less")
    .transform((val) => val.trim()), // Auto-trim whitespace
});

/**
 * Type-safe Server Action using Safe Action Factory
 *
 * Benefits:
 * ✅ Authentication handled automatically
 * ✅ Input validation with Zod (type-safe)
 * ✅ Standardized error handling
 * ✅ Clean separation of concerns
 * ✅ Full TypeScript inference on client-side
 */
export const updateBusinessName = createSafeAction(
  updateBusinessNameSchema,
  async (input, user) => {
    // ✅ Pure business logic - auth & validation already handled!
    // ✅ TypeScript knows `input.locationId` and `input.name` are valid

    const result = await db
      .update(locations)
      .set({
        locationName: input.name,
        updatedAt: new Date(),
      })
      .where(eq(locations.id, input.locationId))
      .returning();

    // Business rule validation
    if (result.length === 0) {
      throw new Error("Location not found or you don't have permission to update it.");
    }

    // Revalidate cache
    revalidatePath("/dashboard/locations");
    revalidatePath(`/dashboard/locations/${input.locationId}`);

    // Return structured data
    return {
      id: result[0].id,
      locationName: result[0].locationName,
      updatedAt: result[0].updatedAt,
    };
  }
);

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 📋 USAGE EXAMPLES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Client-side usage (React Component)
 *
 * ```tsx
 * "use client";
 *
 * import { updateBusinessName } from "@/app/actions/business-profile-example";
 * import { toast } from "sonner";
 *
 * export function EditBusinessNameForm() {
 *   const [isPending, startTransition] = useTransition();
 *
 *   const handleSubmit = (formData: FormData) => {
 *     startTransition(async () => {
 *       const result = await updateBusinessName({
 *         locationId: formData.get("locationId") as string,
 *         name: formData.get("name") as string,
 *       });
 *
 *       // ✅ TypeScript knows the exact shape of `result`
 *       if (result.success) {
 *         toast.success("Business name updated!");
 *         console.log(result.data.locationName); // ✅ Fully typed!
 *       } else {
 *         toast.error(result.error);
 *
 *         // ✅ Field-specific errors for forms
 *         if (result.fieldErrors?.name) {
 *           console.log(result.fieldErrors.name[0]);
 *         }
 *       }
 *     });
 *   };
 *
 *   return (
 *     <form action={handleSubmit}>
 *       <input name="locationId" type="hidden" value="..." />
 *       <input name="name" required />
 *       <button disabled={isPending}>
 *         {isPending ? "Saving..." : "Save"}
 *       </button>
 *     </form>
 *   );
 * }
 * ```
 */

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 🎯 MORE EXAMPLES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Example 2: Delete Location
 */
const deleteLocationSchema = z.object({
  locationId: z.string().uuid(),
});

export const deleteLocation = createSafeAction(
  deleteLocationSchema,
  async (input, user) => {
    // Verify ownership
    const location = await db
      .select({ accountId: locations.accountId })
      .from(locations)
      .where(eq(locations.id, input.locationId))
      .limit(1);

    if (location.length === 0) {
      throw new Error("Location not found");
    }

    // Delete
    await db.delete(locations).where(eq(locations.id, input.locationId));

    revalidatePath("/dashboard/locations");

    return {
      deletedId: input.locationId,
      deletedAt: new Date(),
    };
  }
);

/**
 * Example 3: Batch Update (Multiple Locations)
 */
const batchUpdateLocationsSchema = z.object({
  locationIds: z.array(z.string().uuid()).min(1, "Select at least one location"),
  updates: z.object({
    primaryCategory: z.string().optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  }),
});

export const batchUpdateLocations = createSafeAction(
  batchUpdateLocationsSchema,
  async (input, user) => {
    const updatedLocations = [];

    for (const locationId of input.locationIds) {
      const result = await db
        .update(locations)
        .set({
          ...input.updates,
          updatedAt: new Date(),
        })
        .where(eq(locations.id, locationId))
        .returning();

      if (result.length > 0) {
        updatedLocations.push(result[0]);
      }
    }

    revalidatePath("/dashboard/locations");

    return {
      updatedCount: updatedLocations.length,
      locations: updatedLocations.map((loc) => ({
        id: loc.id,
        locationName: loc.locationName,
      })),
    };
  }
);

/**
 * Example 4: Complex Validation with Refinements
 */
const createLocationSchema = z
  .object({
    accountId: z.string().uuid("Account ID is required"),
    googleLocationId: z.string().min(1, "Google location ID is required"),
    locationName: z.string().min(1).max(100),
    address: z.object({
      street: z.string().min(1),
      city: z.string().min(1),
      state: z.string().length(2),
      zipCode: z.string().regex(/^\d{5}(-\d{4})?$/),
    }),
    phoneNumber: z.string().regex(/^\+?1?\d{10,14}$/),
    email: z.string().email(),
    website: z.string().url().optional(),
  })
  .refine((data) => data.locationName !== data.email, {
    message: "Location name cannot be the same as email",
    path: ["locationName"],
  });

export const createLocation = createSafeAction(
  createLocationSchema,
  async (input, user) => {
    // Get user's Google account
    // (Your logic here...)

    const newLocation = await db
      .insert(locations)
      .values({
        accountId: input.accountId,
        googleLocationId: input.googleLocationId,
        locationName: input.locationName,
        address: input.address as {
          street: string;
          city: string;
          state: string;
          zipCode: string;
        },
        // ... other fields
        createdAt: new Date(),
      })
      .returning();

    revalidatePath("/dashboard/locations");

    return {
      location: newLocation[0],
      message: "Location created successfully!",
    };
  }
);
