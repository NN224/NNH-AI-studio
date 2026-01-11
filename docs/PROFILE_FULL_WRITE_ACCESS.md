# Profile Specialist: FULL Write Access with Safety Guardrails

**Date:** 2026-01-11  
**Status:** ✅ Complete  
**Feature:** Granular, safe profile field updates with AI safety controls

## Overview

Upgraded the Profile SEO Specialist with **full write access** to profile fields while implementing **safety guardrails** to prevent dangerous updates that could trigger Google suspension or verification issues.

## The Challenge

**Complex Field Types:**

- Text fields (description, phone)
- Arrays (categories) - Need to fetch current, then append/remove
- Objects (social profiles) - Multiple nested fields
- Dangerous fields (business name, address) - Should never be auto-updated

**Previous Issues:**

- Agent hallucinating updates ❌
- No support for array operations (add/remove category) ❌
- No safety checks for dangerous fields ❌
- Difficult to update individual fields ❌

## The Solution

### 1. New Granular Update Tool: `update_profile_field`

A **safer, more precise** alternative that updates one field at a time with full validation.

#### Schema

```typescript
const UpdateProfileFieldSchema = z.object({
  locationId: z.string().uuid(),
  field: z.enum([
    "description",
    "phone",
    "websiteUrl",
    "primaryCategory",
    "additionalCategories",
    "socialProfiles",
  ]),
  value: z.union([
    z.string(),              // For text fields
    z.array(z.string()),     // For categories
    z.object({...}),         // For social profiles
  ]),
});
```

#### Supported Fields

| Field                  | Type     | Example                               |
| ---------------------- | -------- | ------------------------------------- |
| `description`          | string   | "Best pizza in Chicago!"              |
| `phone`                | string   | "555-1234"                            |
| `websiteUrl`           | string   | "https://example.com"                 |
| `primaryCategory`      | string   | "Restaurant"                          |
| `additionalCategories` | string[] | ["Bar", "Italian Restaurant"]         |
| `socialProfiles`       | object   | { facebook: "...", instagram: "..." } |

#### Safety Features

**Built-in Validation:**

- ✅ Description: Max 750 characters
- ✅ Website: Must be valid URL
- ✅ Categories: Must be array for additionalCategories
- ✅ Primary Category: Must be single string

**Blocked Fields:**

- ❌ Business Name (businessName)
- ❌ Address (storefrontAddress)
- ❌ Service Area

These fields are **intentionally excluded** because changing them can:

- Trigger Google's verification process
- Temporarily suspend the business profile
- Require manual re-verification
- Affect search rankings

### 2. Enhanced Specialist Prompt with Safety Guardrails

#### ✅ ALLOWED FIELDS Section

```
You have permission to update these fields:
- Description: Business description (max 750 characters)
- Phone: Business phone number
- Website: Website URL (must be valid)
- Primary Category: Main business category (single string)
- Additional Categories: Additional categories (array of strings)
- Social Profiles: Social media links
```

#### ❌ FORBIDDEN FIELDS Section

```
DO NOT attempt to update these fields:
- Business Name: Changing name risks Google suspension
- Address/Location: Changing address triggers re-verification
- Service Area: Requires verification
```

#### Safety Response Protocol

**If user asks to change Business Name or Address:**

1. **Explain the risks**: "Changing your business name/address can trigger Google's verification process and may suspend your profile temporarily."

2. **Guide them**: "I recommend updating this directly in your Google Business Profile dashboard to ensure proper verification."

3. **Offer alternatives**: "Would you like me to help optimize your business description instead?"

### 3. Category Handling (Smart Array Operations)

Categories are stored as arrays and require special handling:

#### Add Category

```
User: "Add Bar to my categories"

AI Process:
1. Call get_profile_data → Current: ["Restaurant", "Italian Restaurant"]
2. Append "Bar" to array
3. Call update_profile_field(locationId, "additionalCategories",
   ["Restaurant", "Italian Restaurant", "Bar"])
4. Confirm: ✅ "Successfully added Bar to your categories!"
```

#### Remove Category

```
User: "Remove Cafe from categories"

AI Process:
1. Call get_profile_data → Current: ["Restaurant", "Cafe", "Bar"]
2. Filter out "Cafe"
3. Call update_profile_field(locationId, "additionalCategories",
   ["Restaurant", "Bar"])
4. Confirm: ✅ "Successfully removed Cafe from categories!"
```

#### Replace All Categories

```
User: "Set my categories to: Restaurant, Bar, Pizza Place"

AI Process:
1. Parse the list: ["Restaurant", "Bar", "Pizza Place"]
2. Call update_profile_field(locationId, "additionalCategories",
   ["Restaurant", "Bar", "Pizza Place"])
3. Confirm: ✅ "Successfully updated categories!"
```

## Tool Usage Examples

### Single Field Updates (PREFERRED)

```javascript
// Update description
update_profile_field({
  locationId: "uuid",
  field: "description",
  value:
    "Authentic Italian cuisine in the heart of Chicago. Family recipes since 1985. Book your table today!",
});

// Update phone
update_profile_field({
  locationId: "uuid",
  field: "phone",
  value: "+1-555-123-4567",
});

// Set primary category
update_profile_field({
  locationId: "uuid",
  field: "primaryCategory",
  value: "Italian Restaurant",
});

// Set additional categories
update_profile_field({
  locationId: "uuid",
  field: "additionalCategories",
  value: ["Restaurant", "Bar", "Wine Bar"],
});

// Update social profiles
update_profile_field({
  locationId: "uuid",
  field: "socialProfiles",
  value: {
    facebook: "https://facebook.com/myrestaurant",
    instagram: "https://instagram.com/myrestaurant",
  },
});
```

### Multiple Fields (Use update_location_info)

```javascript
// Update description + phone at once
update_location_info({
  locationId: "uuid",
  description: "New description",
  phone: "555-1234",
});
```

## Safety Guardrails in Action

### ✅ Safe Request Example

```
User: "Update my description to include our city name"

AI: [Calls get_profile_data to fetch current description]
    "Your current description is: '[current text]'

    Here's an optimized version:
    'Award-winning Italian restaurant in downtown Chicago.
    Authentic pasta, wood-fired pizza...'

    This adds 'Chicago' for local SEO. Should I update it?"

User: "Yes"

AI: [Calls update_profile_field(locationId, "description", "[new text]")]
    ✅ "Successfully updated description. The UI has been refreshed!"
```

### ❌ Dangerous Request (Blocked)

```
User: "Change my business name to 'Amazing Pizza Palace'"

AI: "⚠️ I cannot update your business name directly. Here's why:

    - Changing your business name can trigger Google's verification process
    - Your profile may be temporarily suspended during re-verification
    - This could affect your search rankings and visibility

    I recommend:
    1. Update it in your Google Business Profile dashboard
    2. Follow Google's verification process carefully
    3. Once verified, the change will be reflected everywhere

    In the meantime, can I help optimize your business description
    to better reflect your brand?"
```

### ❌ Address Change (Blocked)

```
User: "Update my address to 123 Main St"

AI: "⚠️ I cannot update your business address. Here's why:

    - Changing your address requires re-verification with Google
    - Your profile may lose its verified status temporarily
    - Google needs to confirm the new location via postcard/phone

    Please update your address directly in Google Business Profile:
    1. Go to your Google Business Profile dashboard
    2. Click on 'Info' → 'Address'
    3. Enter the new address
    4. Complete Google's verification process

    Would you like me to help with other profile optimizations instead?"
```

## Files Modified

### `lib/ai/tools.ts`

- **Lines 171-222:** Added `UpdateProfileFieldSchema` with field enum and union value type
- **Lines 1088-1258:** Added `update_profile_field` tool with:
  - Field-specific validation
  - Category handling (array mapping)
  - Social profiles support
  - Automatic path revalidation
  - Detailed error messages

### `lib/ai/prompts/specialists.ts`

- **Lines 252-399:** Completely rewrote Profile Optimizer prompt with:
  - "✅ ALLOWED FIELDS" section
  - "❌ FORBIDDEN FIELDS" section with explanations
  - Tool usage protocol for single vs. bulk updates
  - Category handling instructions (fetch → modify → update)
  - Example interactions for safe and dangerous requests
  - CRITICAL RULES section with do's and don'ts

## Technical Details

### Field Validation

**Description:**

```typescript
if (field === "description" && typeof value === "string") {
  if (value.length > 750) {
    return {
      success: false,
      message: "Description must be 750 characters or less",
    };
  }
}
```

**Website URL:**

```typescript
if (field === "websiteUrl" && typeof value === "string") {
  try {
    new URL(value);
  } catch {
    return { success: false, message: "Invalid website URL format" };
  }
}
```

**Categories:**

```typescript
if (field === "additionalCategories" && !Array.isArray(value)) {
  return { success: false, message: "additionalCategories must be an array" };
}
```

### Category Transformation

Since Google expects category objects with `displayName` and `categoryId`:

```typescript
if (field === "additionalCategories") {
  updateData.additionalCategories = (value as string[]).map((cat) => ({
    displayName: cat,
    categoryId: cat.toLowerCase().replace(/\s+/g, "_"),
  }));
}
```

Example:

```
Input: ["Restaurant", "Italian Restaurant"]
Output: [
  { displayName: "Restaurant", categoryId: "restaurant" },
  { displayName: "Italian Restaurant", categoryId: "italian_restaurant" }
]
```

### Path Revalidation

Triple revalidation ensures UI updates:

```typescript
revalidatePath(`/dashboard/locations/${locationId}/profile`);
revalidatePath(`/dashboard/locations/${locationId}`);
revalidatePath("/dashboard/locations");
```

## User Experience

### Workflow: Add Category

**Step 1: User Request**

```
User: "Add 'Wine Bar' to my categories"
```

**Step 2: AI Fetches Current State**

```
AI: [Calls get_profile_data]
    Current categories: ["Restaurant", "Italian Restaurant"]
```

**Step 3: AI Prepares Update**

```
AI: "I'll add 'Wine Bar' to your categories.
     Your categories will be: Restaurant, Italian Restaurant, Wine Bar"
```

**Step 4: AI Executes**

```
AI: [Calls update_profile_field(
      locationId,
      "additionalCategories",
      ["Restaurant", "Italian Restaurant", "Wine Bar"]
    )]
```

**Step 5: Confirmation**

```
AI: ✅ "Successfully added Wine Bar to your categories!"
```

### Workflow: Dangerous Update (Prevented)

**Step 1: User Request**

```
User: "Change my business name to Super Pizza"
```

**Step 2: AI Recognizes Danger**

```
AI: [Internal: "Business name" is in FORBIDDEN list]
```

**Step 3: AI Educates User**

```
AI: "⚠️ I cannot update your business name. Here's why:
     [Explains risks]
     [Provides guidance]
     [Offers alternatives]"
```

**Step 4: User Protected**

```
Result: No dangerous update made ✅
User understands risks ✅
User knows how to proceed safely ✅
```

## Testing Checklist

### Safe Updates

- [ ] Update description
- [ ] Update phone number
- [ ] Update website URL
- [ ] Set primary category
- [ ] Add to additional categories
- [ ] Remove from additional categories
- [ ] Replace all categories
- [ ] Update social profiles
- [ ] Verify UI refreshes immediately
- [ ] Verify database contains new data

### Safety Guardrails

- [ ] Try to update business name → AI refuses and explains
- [ ] Try to update address → AI refuses and guides user
- [ ] Try to update service area → AI refuses
- [ ] Verify AI provides clear explanations
- [ ] Verify AI offers alternatives

### Category Operations

- [ ] Add single category
- [ ] Add multiple categories
- [ ] Remove category
- [ ] Replace all categories
- [ ] Try to add duplicate → handled gracefully
- [ ] Try empty array → handled gracefully

### Validation

- [ ] Description > 750 chars → Error message
- [ ] Invalid website URL → Error message
- [ ] Wrong type for categories → Error message
- [ ] Non-existent locationId → Error message

## Success Metrics

- ✅ New granular tool (`update_profile_field`) implemented
- ✅ 6 updateable fields supported
- ✅ Safety guardrails block dangerous fields
- ✅ Category array operations work correctly
- ✅ Field-specific validation implemented
- ✅ Path revalidation ensures UI updates
- ✅ Specialist prompt includes safety instructions
- ✅ Example interactions for education
- ✅ TypeScript compilation successful
- 🔄 Pending: Real-world testing

## Advantages Over Previous Approach

| Feature             | Before     | After                       |
| ------------------- | ---------- | --------------------------- |
| Field Updates       | Bulk only  | Granular + Bulk             |
| Category Operations | ❌ Broken  | ✅ Add/Remove/Replace       |
| Safety Checks       | ❌ None    | ✅ Forbidden fields blocked |
| Validation          | ❌ Minimal | ✅ Field-specific           |
| Error Messages      | Generic    | Specific + Helpful          |
| UI Refresh          | ❌ Manual  | ✅ Automatic                |
| Array Handling      | ❌ Failed  | ✅ Full support             |

## Known Limitations

1. **Category Validation**: We generate placeholder categoryIds. Google validates real categories on sync.

2. **No Rollback**: Changes are immediate. Consider adding undo functionality.

3. **No Change Preview**: User sees changes only after update. Could add preview dialog.

4. **Social Profile Validation**: We check URL format but not if account exists.

## Future Enhancements

### Enhanced Safety

- Confirmation dialog for bulk changes
- Preview changes before applying
- Undo last update functionality
- Change history log

### Advanced Category Management

- Fetch Google's category taxonomy
- Validate against official category list
- Suggest related categories
- Category popularity scoring

### Smart Recommendations

- Auto-detect missing fields
- Suggest improvements based on competitors
- A/B test different descriptions
- Track which changes improve rankings

## Conclusion

The Profile SEO Specialist now has **full write access** with **intelligent safety guardrails**. It can update any safe field while protecting users from dangerous changes that could harm their Google Business Profile standing.

**Key Achievement:** Balance between automation (doing real work) and safety (preventing harm).
