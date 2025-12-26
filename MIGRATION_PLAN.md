# Safe Action Factory Migration Plan

## Overview
Systematic migration of existing Server Actions to the Safe Action Factory pattern for improved type safety, consistency, and maintainability.

## Migration Priority Matrix

### Phase 1: Core Authentication & Settings (Week 1)
These actions are used frequently and need immediate standardization.

| Action File | Current Pattern | Priority | Complexity | Notes |
|------------|-----------------|----------|------------|-------|
| `auth.ts` | Manual validation | HIGH | Low | Simple auth flows, easy win |
| `location-settings.ts` | Manual auth checks | HIGH | Medium | Critical for auto-reply feature |
| `sync.ts` (triggerGlobalSync) | Manual auth | HIGH | Medium | Core sync orchestrator entry |

### Phase 2: CRUD Operations (Week 2)
Standard CRUD operations that benefit from validation and error handling.

| Action File | Current Pattern | Priority | Complexity | Notes |
|------------|-----------------|----------|------------|-------|
| `locations.ts` | Manual everything | MEDIUM | High | Complex Google API integration |
| `attributes.ts` | Manual validation | MEDIUM | Low | Simple CRUD for business attributes |
| `ai-description.ts` | Manual auth | MEDIUM | Low | AI generation wrapper |

### Phase 3: Complex Operations (Week 3)
Actions with external API dependencies and complex business logic.

| Action File | Current Pattern | Priority | Complexity | Notes |
|------------|-----------------|----------|------------|-------|
| `reviews.ts` | Has Zod, needs factory | LOW | High | Already uses Zod schemas |
| `ai-reply.ts` | Manual validation | LOW | Medium | AI integration |

## Migration Steps per Action

### Step 1: Analyze Current Implementation
```typescript
// Before: Manual pattern in location-settings.ts
export async function updateLocationSettingsAction(
  locationId: string,
  settings: LocationSettings
): Promise<ActionResult> {
  try {
    const supabase = createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return { success: false, error: "Unauthorized" };
    }
    // ... manual validation
    // ... business logic
  } catch (error) {
    return { success: false, error: "Failed" };
  }
}
```

### Step 2: Define Zod Schema
```typescript
const updateLocationSettingsSchema = z.object({
  locationId: z.string().uuid(),
  settings: z.object({
    autoReply: z.object({
      enabled: z.boolean(),
      // ... rest of schema
    })
  })
});
```

### Step 3: Migrate to Safe Action
```typescript
// After: Using Safe Action Factory
export const updateLocationSettings = createSafeAction(
  updateLocationSettingsSchema,
  async (input, user) => {
    // Ownership check
    const location = await db.select()
      .from(locations)
      .where(and(
        eq(locations.id, input.locationId),
        eq(locations.accountId, /* user's account */)
      ))
      .limit(1);

    if (location.length === 0) {
      throw new Error("Location not found or no permission");
    }

    // Update settings
    const result = await db.update(locations)
      .set({ settings: input.settings })
      .where(eq(locations.id, input.locationId))
      .returning();

    revalidatePath(`/dashboard/locations/${input.locationId}`);
    return result[0];
  }
);
```

## Breaking Changes & Compatibility

### Return Type Changes
**Before:**
```typescript
interface ActionResult {
  success: boolean;
  error?: string;
  data?: any;
  message?: string;
}
```

**After (ActionState):**
```typescript
type ActionState<T> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
}
```

### Client-Side Updates Required
```typescript
// Update all client components that use the actions

// Before
const result = await updateLocationAction(id, name);
if (result.success) {
  toast.success(result.message || "Updated");
}

// After
const result = await updateLocation({ locationId: id, name });
if (result.success) {
  toast.success("Updated successfully");
  console.log(result.data); // Now fully typed!
}
```

## Testing Strategy

### 1. Unit Tests for Each Migrated Action
```typescript
// __tests__/actions/location-settings.test.ts
import { updateLocationSettings } from "@/app/actions/location-settings";

describe("updateLocationSettings", () => {
  it("should validate input", async () => {
    const result = await updateLocationSettings({
      locationId: "invalid-uuid",
      settings: {} as any
    });

    expect(result.success).toBe(false);
    expect(result.fieldErrors?.locationId).toBeDefined();
  });

  it("should update settings successfully", async () => {
    // Mock authenticated user
    // Mock database calls
    const result = await updateLocationSettings({
      locationId: "valid-uuid",
      settings: validSettings
    });

    expect(result.success).toBe(true);
    expect(result.data?.settings).toEqual(validSettings);
  });
});
```

### 2. Integration Tests
- Test with actual Supabase auth
- Verify RLS policies are respected
- Check Inngest event triggering

### 3. E2E Tests
- Test full user flows with migrated actions
- Verify error messages display correctly
- Check optimistic updates still work

## Rollback Plan

If issues arise during migration:

1. **Keep Old Actions**: Don't delete old implementations immediately
2. **Feature Flag**: Use environment variable to switch between old/new
```typescript
const updateLocation = process.env.USE_SAFE_ACTIONS === 'true'
  ? updateLocationSafe
  : updateLocationOld;
```

3. **Gradual Rollout**: Migrate one action at a time
4. **Monitor Errors**: Track error rates and types in production

## Success Metrics

- [ ] 100% of actions using Safe Action Factory
- [ ] 0% increase in error rates
- [ ] Reduced lines of code (est. 30% reduction)
- [ ] Full TypeScript inference in all client components
- [ ] Standardized error messages across platform
- [ ] All actions have ownership verification where needed

## Timeline

| Week | Phase | Actions to Migrate | Deliverable |
|------|-------|-------------------|-------------|
| 1 | Core | auth.ts, location-settings.ts, sync.ts | 3 core actions migrated |
| 2 | CRUD | locations.ts, attributes.ts | 2 CRUD actions migrated |
| 3 | Complex | reviews.ts, ai-reply.ts | All actions migrated |
| 4 | Polish | Testing, documentation | Full test coverage |

## Code Examples for Common Patterns

### Pattern 1: Simple CRUD
```typescript
const deleteLocationSchema = z.object({
  locationId: z.string().uuid()
});

export const deleteLocation = createSafeAction(
  deleteLocationSchema,
  async (input, user) => {
    // Verify ownership through enhanced action
    const location = await verifyLocationOwnership(input.locationId, user.id);

    await db.delete(locations)
      .where(eq(locations.id, input.locationId));

    revalidatePath('/dashboard/locations');
    return { deleted: true, locationId: input.locationId };
  }
);
```

### Pattern 2: External API Call
```typescript
const generateDescriptionSchema = z.object({
  locationId: z.string().uuid(),
  tone: z.enum(['professional', 'casual', 'friendly'])
});

export const generateDescription = createSafeAction(
  generateDescriptionSchema,
  async (input, user) => {
    const location = await getLocationWithOwnership(input.locationId, user.id);

    // Call AI API
    const description = await generateAIDescription({
      businessName: location.locationName,
      tone: input.tone
    });

    // Save to database
    await db.update(locations)
      .set({ description })
      .where(eq(locations.id, input.locationId));

    return { description, locationId: input.locationId };
  }
);
```

### Pattern 3: Batch Operation
```typescript
const batchUpdateSchema = z.object({
  locationIds: z.array(z.string().uuid()).min(1).max(100),
  updates: z.object({
    category: z.string().optional(),
    enabled: z.boolean().optional()
  })
});

export const batchUpdateLocations = createSafeAction(
  batchUpdateSchema,
  async (input, user) => {
    const results = [];

    for (const locationId of input.locationIds) {
      try {
        const result = await db.update(locations)
          .set(input.updates)
          .where(eq(locations.id, locationId))
          .returning();
        results.push(result[0]);
      } catch (error) {
        // Continue with others
        console.error(`Failed to update ${locationId}:`, error);
      }
    }

    revalidatePath('/dashboard/locations');
    return { updated: results.length, total: input.locationIds.length };
  }
);
```

## Developer Guidelines

### DO's
✅ Always define Zod schemas for input validation
✅ Use descriptive error messages
✅ Verify ownership before mutations
✅ Revalidate relevant paths after mutations
✅ Return structured data, not just success flags
✅ Add JSDoc comments to exported actions

### DON'Ts
❌ Don't skip validation "because UI validates"
❌ Don't return inconsistent response shapes
❌ Don't forget to handle rate limits
❌ Don't expose internal error details to users
❌ Don't bypass RLS without explicit reason

## Support & Questions

- Review the Safe Action Guide: `/lib/SAFE_ACTION_GUIDE.md`
- Check examples: `/app/actions/business-profile-example.ts`
- Enhanced patterns: `/lib/safe-action-enhanced.ts`

## Checklist for Each Migration

- [ ] Identify all return points in current action
- [ ] Define complete Zod schema with validation messages
- [ ] Implement ownership verification if needed
- [ ] Migrate business logic to factory handler
- [ ] Update all client components using the action
- [ ] Add unit tests for the migrated action
- [ ] Test error scenarios manually
- [ ] Update any documentation
- [ ] Remove old implementation (after testing)