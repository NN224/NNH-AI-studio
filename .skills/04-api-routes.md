# 🔌 Next.js 16 API Routes - Best Practices

## 🎯 **Core Pattern (Copy This!)**

```typescript
// app/api/[feature]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { YourSchema } from '@/lib/contracts';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

export async function POST(request: NextRequest) {
  try {
    // 1. Auth check
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // 2. Parse & validate
    const body = await request.json();
    const validated = YourSchema.parse(body);

    // 3. Business logic
    const result = await yourFunction(validated, user.id);

    // 4. Success response
    return NextResponse.json({
      success: true,
      data: result,
    });

  } catch (error) {
    // Validation errors
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.errors },
        { status: 400 }
      );
    }

    // Other errors
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

---

## 🔥 **Real Examples from Plan**

### **1. POST /api/gmb/sync/reviews**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { SyncReviewsSchema } from '@/lib/contracts/gmb';
import { syncReviews } from '@/lib/gmb/sync';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { locationId } = SyncReviewsSchema.parse(body);

    // Trigger Inngest job
    await syncReviews({ locationId, userId: user.id });

    return NextResponse.json({
      success: true,
      message: 'Sync started',
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
```

### **2. POST /api/reviews/ai-reply**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { GenerateAIReplySchema } from '@/lib/contracts/reviews';
import { generateReply } from '@/lib/ai/reply-generator';
import { db } from '@/lib/db';
import { gmbReviews } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = GenerateAIReplySchema.parse(body);

    // Get review
    const [review] = await db
      .select()
      .from(gmbReviews)
      .where(eq(gmbReviews.id, validated.reviewId));

    if (!review) {
      return NextResponse.json(
        { error: 'Review not found' },
        { status: 404 }
      );
    }

    // Generate AI reply
    const reply = await generateReply({
      rating: review.rating,
      comment: review.comment,
      tone: validated.tone,
    });

    return NextResponse.json({
      success: true,
      data: { reply },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
```

### **3. GET /api/locations (with query params)**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { gmbLocations } from '@/lib/db/schema';
import { createClient } from '@/lib/supabase/server';
import { eq } from 'drizzle-orm';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get query params
    const { searchParams } = new URL(request.url);
    const accountId = searchParams.get('accountId');

    if (!accountId) {
      return NextResponse.json(
        { error: 'accountId required' },
        { status: 400 }
      );
    }

    // Query database
    const locations = await db
      .select()
      .from(gmbLocations)
      .where(eq(gmbLocations.accountId, accountId));

    return NextResponse.json({
      success: true,
      data: locations,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
```

---

## ✅ **Checklist**

```
□ Auth check at start
□ Input validation with Zod
□ Proper error handling
□ Consistent response format
□ Type-safe (no any)
□ Tested with Postman/Thunder Client
```

---

## 🚨 **Common Mistakes**

**1. No Auth Check**
```typescript
// ❌ BAD
export async function POST(request: Request) {
  // Anyone can call this!
}

// ✅ GOOD
export async function POST(request: Request) {
  const { user } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}
```

**2. No Validation**
```typescript
// ❌ BAD
const body = await request.json();
// Use body directly - DANGEROUS!

// ✅ GOOD
const validated = YourSchema.parse(body);
```

---

## 🎯 **Next:** `05-supabase-integration.md`
