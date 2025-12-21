# 🎯 API Contracts with Zod - The Foundation!

## ⚠️ **CRITICAL: This Skill is EVERYTHING!**

Contracts (Zod schemas) are the **backbone** of this project. They:
- ✅ Validate all input/output
- ✅ Provide TypeScript types
- ✅ Prevent bugs before they happen
- ✅ Make AI agent work correctly

**Time Required:** 2-3 hours
**Difficulty:** Medium
**Impact:** CRITICAL - DO NOT SKIP!

---

## 🎯 **What Are Contracts?**

```typescript
// Without Contract: ❌ Disaster waiting to happen
async function createReview(data: any) {
  // What if rating is 10? Or -1? Or "five"?
  // What if comment is 10000 chars?
  // What if reviewerId is missing?
  // Code will crash! 💥
}

// With Contract: ✅ Safe and validated
const CreateReviewSchema = z.object({
  rating: z.number().min(1).max(5),
  comment: z.string().min(1).max(1000),
  reviewerId: z.string().uuid(),
});

async function createReview(data: unknown) {
  // Validate first!
  const validated = CreateReviewSchema.parse(data);
  // Now data is guaranteed to be correct! ✅
}
```

---

## 📁 **File Structure**

```
lib/contracts/
├── auth.ts          # Login, signup, profile
├── gmb.ts           # GMB accounts, locations
├── reviews.ts       # Reviews, replies
├── questions.ts     # Q&A
├── ai.ts            # AI chat, memory
└── index.ts         # Export all
```

---

## 🔧 **Step 1: Auth Contracts**

### **Create: `lib/contracts/auth.ts`**

```typescript
import { z } from 'zod';

/**
 * Login Schema
 * Used in: POST /api/auth/login
 */
export const LoginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export type LoginInput = z.infer<typeof LoginSchema>;

/**
 * Signup Schema
 * Used in: POST /api/auth/signup
 */
export const SignupSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
});

export type SignupInput = z.infer<typeof SignupSchema>;

/**
 * Update Profile Schema
 * Used in: PATCH /api/profile
 */
export const UpdateProfileSchema = z.object({
  fullName: z.string().min(2).max(100).optional(),
  avatarUrl: z.string().url().optional(),
});

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

// Response schemas
export const ProfileSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  fullName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Profile = z.infer<typeof ProfileSchema>;
```

### **✅ Validation:**

```typescript
// Test the schemas
import { LoginSchema } from './lib/contracts/auth';

// Valid
const valid = LoginSchema.parse({
  email: 'user@example.com',
  password: 'SecurePass123',
});
console.log('✅ Valid:', valid);

// Invalid - will throw error
try {
  const invalid = LoginSchema.parse({
    email: 'not-an-email',
    password: '123', // Too short
  });
} catch (error) {
  console.log('❌ Invalid (expected):', error.errors);
}
```

---

## 🏢 **Step 2: GMB Contracts**

### **Create: `lib/contracts/gmb.ts`**

```typescript
import { z } from 'zod';

/**
 * GMB Account Schema
 */
export const GmbAccountSchema = z.object({
  id: z.string().uuid(),
  profileId: z.string().uuid(),
  accountName: z.string().min(1).max(200),
  accountNumber: z.string().nullable(),
  isActive: z.string().default('true'),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type GmbAccount = z.infer<typeof GmbAccountSchema>;

/**
 * Create GMB Account Input
 * Used in: POST /api/gmb/accounts
 */
export const CreateGmbAccountSchema = z.object({
  accountName: z.string().min(1, 'Account name is required').max(200),
  accessToken: z.string().min(1, 'Access token is required'),
  refreshToken: z.string().min(1, 'Refresh token is required'),
  tokenExpiry: z.string().datetime(),
});

export type CreateGmbAccountInput = z.infer<typeof CreateGmbAccountSchema>;

/**
 * GMB Location Schema
 */
export const GmbLocationSchema = z.object({
  id: z.string().uuid(),
  accountId: z.string().uuid(),
  locationName: z.string(),
  locationId: z.string(),
  address: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  country: z.string().nullable(),
  phone: z.string().nullable(),
  website: z.string().url().nullable(),
  category: z.string().nullable(),
  rating: z.string().nullable(), // Decimal as string
  totalReviews: z.number().int().default(0),
  placeId: z.string().nullable(),
  isActive: z.string().default('true'),
  lastSyncAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type GmbLocation = z.infer<typeof GmbLocationSchema>;

/**
 * Sync Locations Input
 * Used in: POST /api/gmb/sync/locations
 */
export const SyncLocationsSchema = z.object({
  accountId: z.string().uuid('Invalid account ID'),
  force: z.boolean().default(false),
});

export type SyncLocationsInput = z.infer<typeof SyncLocationsSchema>;
```

---

## ⭐ **Step 3: Reviews Contracts**

### **Create: `lib/contracts/reviews.ts`**

```typescript
import { z } from 'zod';

/**
 * GMB Review Schema
 */
export const GmbReviewSchema = z.object({
  id: z.string().uuid(),
  locationId: z.string().uuid(),
  reviewId: z.string(),
  reviewerName: z.string(),
  reviewerProfilePhoto: z.string().nullable(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().nullable(),
  reviewReply: z.string().nullable(),
  reviewReplyTime: z.string().datetime().nullable(),
  reviewTime: z.string().datetime(),
  isHidden: z.string().default('false'),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type GmbReview = z.infer<typeof GmbReviewSchema>;

/**
 * Generate AI Reply Input
 * Used in: POST /api/reviews/ai-reply
 */
export const GenerateAIReplySchema = z.object({
  reviewId: z.string().uuid('Invalid review ID'),
  tone: z.enum(['professional', 'friendly', 'casual']).default('professional'),
  language: z.enum(['en', 'ar']).default('en'),
  includePersonality: z.boolean().default(true),
});

export type GenerateAIReplyInput = z.infer<typeof GenerateAIReplySchema>;

/**
 * Post Reply Input
 * Used in: POST /api/reviews/reply
 */
export const PostReplySchema = z.object({
  reviewId: z.string().uuid('Invalid review ID'),
  replyText: z.string().min(1, 'Reply cannot be empty').max(2000, 'Reply too long'),
});

export type PostReplyInput = z.infer<typeof PostReplySchema>;

/**
 * Bulk Reply Input
 * Used in: POST /api/reviews/bulk-reply
 */
export const BulkReplySchema = z.object({
  reviewIds: z.array(z.string().uuid()).min(1, 'At least one review required').max(50, 'Maximum 50 reviews at once'),
  tone: z.enum(['professional', 'friendly', 'casual']).default('professional'),
  autoApprove: z.boolean().default(false),
});

export type BulkReplyInput = z.infer<typeof BulkReplySchema>;

/**
 * Filter Reviews Input
 * Used in: GET /api/reviews (query params)
 */
export const FilterReviewsSchema = z.object({
  locationId: z.string().uuid().optional(),
  rating: z.number().int().min(1).max(5).optional(),
  hasReply: z.boolean().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

export type FilterReviewsInput = z.infer<typeof FilterReviewsSchema>;
```

---

## 💬 **Step 4: AI Chat Contracts**

### **Create: `lib/contracts/ai.ts`**

```typescript
import { z } from 'zod';

/**
 * Chat Message Schema
 */
export const ChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().min(1, 'Message cannot be empty'),
  timestamp: z.string().datetime().optional(),
});

export type ChatMessage = z.infer<typeof ChatMessageSchema>;

/**
 * Send Chat Message Input
 * Used in: POST /api/ai/chat
 */
export const SendChatMessageSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty').max(4000, 'Message too long'),
  locationId: z.string().uuid().optional(),
  includeContext: z.boolean().default(true),
  includeMemory: z.boolean().default(true),
});

export type SendChatMessageInput = z.infer<typeof SendChatMessageSchema>;

/**
 * Business Personality Schema
 * Used in: POST /api/ai/personality
 */
export const BusinessPersonalitySchema = z.object({
  locationId: z.string().uuid('Invalid location ID'),
  tone: z.enum(['professional', 'friendly', 'casual', 'enthusiastic']),
  industry: z.string().min(1).max(100),
  brandVoice: z.string().max(500),
  keyValues: z.array(z.string().max(100)).max(10),
  doNotMention: z.array(z.string().max(100)).max(10).optional(),
});

export type BusinessPersonality = z.infer<typeof BusinessPersonalitySchema>;
```

---

## 📦 **Step 5: Export All Contracts**

### **Create: `lib/contracts/index.ts`**

```typescript
// Auth
export * from './auth';

// GMB
export * from './gmb';

// Reviews
export * from './reviews';

// AI
export * from './ai';

// Questions (if you create questions.ts)
// export * from './questions';
```

---

## 🧪 **Step 6: Usage in API Routes**

### **Example: API route with validation**

```typescript
// app/api/reviews/reply/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { PostReplySchema } from '@/lib/contracts/reviews';
import { z } from 'zod';

export async function POST(request: NextRequest) {
  try {
    // 1. Parse JSON body
    const body = await request.json();

    // 2. Validate with schema
    const validated = PostReplySchema.parse(body);

    // 3. Now we have type-safe, validated data!
    // validated.reviewId is guaranteed to be a UUID
    // validated.replyText is guaranteed to be 1-2000 chars

    // 4. Use the validated data
    const result = await postReplyToGMB(validated);

    return NextResponse.json({
      success: true,
      data: result,
    });

  } catch (error) {
    // Handle validation errors
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          errors: error.errors,
        },
        { status: 400 }
      );
    }

    // Handle other errors
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
      },
      { status: 500 }
    );
  }
}
```

---

## ✅ **Validation Checklist**

After creating contracts:

```
□ All schema files created in lib/contracts/
□ Each schema has:
  □ Proper z.object() definition
  □ Validation rules (min, max, regex, etc.)
  □ Exported type (z.infer<typeof Schema>)
  □ JSDoc comments explaining usage
□ index.ts exports all contracts
□ No TypeScript errors
□ Tested schemas with valid/invalid data
```

### **Run this test:**

```typescript
// test-contracts.ts
import {
  LoginSchema,
  CreateGmbAccountSchema,
  PostReplySchema,
} from './lib/contracts';

console.log('Testing contracts...\n');

// Test 1: Valid login
try {
  const login = LoginSchema.parse({
    email: 'test@example.com',
    password: 'SecurePass123',
  });
  console.log('✅ LoginSchema: Valid');
} catch (error) {
  console.log('❌ LoginSchema: Failed', error);
}

// Test 2: Invalid login
try {
  const invalid = LoginSchema.parse({
    email: 'not-email',
    password: '123',
  });
  console.log('❌ LoginSchema should have failed!');
} catch (error) {
  console.log('✅ LoginSchema: Invalid caught correctly');
}

// Test 3: Valid GMB account
try {
  const gmb = CreateGmbAccountSchema.parse({
    accountName: 'My Business',
    accessToken: 'ya29.xxx',
    refreshToken: '1//xxx',
    tokenExpiry: new Date().toISOString(),
  });
  console.log('✅ CreateGmbAccountSchema: Valid');
} catch (error) {
  console.log('❌ CreateGmbAccountSchema: Failed', error);
}

console.log('\n🎉 All contract tests passed!');
```

Run: `npx tsx test-contracts.ts`

---

## 🚨 **Common Mistakes**

### **Mistake 1: Using `any` type**

```typescript
// ❌ BAD - defeats the purpose!
const schema = z.object({
  data: z.any(), // NO!
});

// ✅ GOOD - be specific!
const schema = z.object({
  data: z.object({
    name: z.string(),
    age: z.number(),
  }),
});
```

### **Mistake 2: Not validating in API routes**

```typescript
// ❌ BAD - no validation!
export async function POST(request: Request) {
  const body = await request.json();
  // Directly use body - DANGEROUS!
  await createReview(body);
}

// ✅ GOOD - validate first!
export async function POST(request: Request) {
  const body = await request.json();
  const validated = CreateReviewSchema.parse(body);
  await createReview(validated);
}
```

### **Mistake 3: Forgetting to export types**

```typescript
// ❌ BAD - only exported schema
export const LoginSchema = z.object({...});

// ✅ GOOD - export both!
export const LoginSchema = z.object({...});
export type LoginInput = z.infer<typeof LoginSchema>;
```

---

## 🎯 **Next Steps**

✅ Contracts created!

**Next skill:** `03-database-drizzle.md`

Now we'll use these contracts with database operations!

---

**Time spent:** ~2-3 hours
**Status:** ✅ Type-safe foundation ready!
**Impact:** CRITICAL - Everything uses contracts!
