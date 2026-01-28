# Rules - Do's and Don'ts

> **Critical rules that must be followed.** Violations cause bugs, security issues, or poor UX.

---

## 🔴 CRITICAL: Never Do These

### 1. Never Use REST API Pattern for CRUD

```typescript
// ❌ WRONG - Don't create API routes for data operations
// app/api/reviews/route.ts
export async function POST(req: Request) {
  const data = await req.json();
  // ...
}

// ❌ WRONG - Don't fetch from API routes
const response = await fetch("/api/reviews", {
  method: "POST",
  body: JSON.stringify(data),
});
```

```typescript
// ✅ CORRECT - Use Server Actions
"use server";
export const createReviewAction = createSafeAction(
  schema,
  async (input, ctx) => {
    return await ctx.db.insert(reviews).values(input).returning();
  },
);

// ✅ CORRECT - Call directly
const result = await createReviewAction(data);
```

### 2. Never Use `any` Type

```typescript
// ❌ WRONG
async function handleData(data: any) { ... }
const result = response as any;

// ✅ CORRECT
async function handleData(data: ReviewInput) { ... }
const result = response as ReviewResponse;
```

### 3. Never Skip Validation

```typescript
// ❌ WRONG - Direct database access without validation
export async function createReview(data: unknown) {
  await db.insert(reviews).values(data); // Dangerous!
}

// ✅ CORRECT - Always validate with Zod
export const createReviewAction = createSafeAction(
  z.object({
    locationId: z.string().uuid(),
    content: z.string().min(1).max(5000),
  }),
  async (input, ctx) => {
    // input is now validated and typed
  },
);
```

### 4. Never Trust Client Input for Authorization

```typescript
// ❌ WRONG - Trusting locationId from client
export const getData = createSafeAction(schema, async (input, ctx) => {
  return await ctx.db.query.reviews.findMany({
    where: eq(reviews.locationId, input.locationId), // Anyone can pass any ID!
  });
});

// ✅ CORRECT - Always verify ownership
export const getData = createSafeAction(schema, async (input, ctx) => {
  const isOwner = await ctx.helpers.verifyLocationOwnership(input.locationId);
  if (!isOwner) throw new Error("Unauthorized");

  return await ctx.db.query.reviews.findMany({
    where: eq(reviews.locationId, input.locationId),
  });
});
```

### 5. Never Use Default Exports

```typescript
// ❌ WRONG
export default function MyComponent() { ... }
export default async function handler() { ... }

// ✅ CORRECT
export function MyComponent() { ... }
export async function myAction() { ... }
```

### 6. Never Hardcode Strings (Use Translations)

```typescript
// ❌ WRONG
<button>Save</button>
<p>No reviews found</p>
toast.success("Review approved!");

// ✅ CORRECT
<button>{t("save")}</button>
<p>{t("reviews.empty")}</p>
toast.success(t("reviews.approved"));
```

### 7. Never Fetch Data in useEffect

```typescript
// ❌ WRONG - Client-side fetching
"use client";
export function Reviews() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch("/api/reviews")
      .then(r => r.json())
      .then(setData);
  }, []);
}

// ✅ CORRECT - Server Component fetches, Client Component receives
// page.tsx (Server Component)
export default async function Page() {
  const data = await getReviews(); // Server-side fetch
  return <ReviewsClient initialData={data} />;
}

// reviews-client.tsx (Client Component)
"use client";
export function ReviewsClient({ initialData }: Props) {
  const [data, setData] = useState(initialData);
  // Interactive logic here
}
```

### 8. Never Create Actions Without Factory

```typescript
// ❌ WRONG - Manual action without auth/validation/error handling
"use server";
export async function updateReview(id: string, reply: string) {
  await db.update(reviews).set({ reply }).where(eq(reviews.id, id));
}

// ✅ CORRECT - Use createSafeAction
("use server");
export const updateReviewAction = createSafeAction(
  z.object({ id: z.string().uuid(), reply: z.string() }),
  async (input, ctx) => {
    await ctx.helpers.verifyReviewOwnership(input.id);
    return await ctx.db
      .update(reviews)
      .set({ reply: input.reply })
      .where(eq(reviews.id, input.id))
      .returning();
  },
);
```

---

## 🧹 Project Hygiene & Organization Rules

To maintain the clean structure of the repository, all AI agents must follow these rules:

1. **The "One Folder" Rule**: NEVER create documentation, plans, or notes in the root directory. All non-code files MUST live in `.ai-docs/`.
2. **No Temporary Files**: Delete any temporary scripts, debug files, or logs (e.g., `test.ts`, `debug.sql`) before finishing a task.
3. **Empty Directory Cleanup**: Always remove empty directories created during refactoring or file deletion.
4. **File Naming**: Strictly use `kebab-case` for all files and directories.
5. **No Clutter**: Any files like `Untitled.md`, `copy.ts`, or generic `script.sh` are strictly forbidden. Use descriptive names and place them in the correct directory.

---

## 🟡 HIGH: Avoid These

### 1. Avoid Sequential Awaits (Use Promise.all)

```typescript
// ❌ SLOW - Each await waits for the previous one
const stats = await getStats(id); // 100ms
const reviews = await getReviews(id); // 150ms
const posts = await getPosts(id); // 100ms
// Total: 350ms

// ✅ FAST - All run in parallel
const [stats, reviews, posts] = await Promise.all([
  getStats(id), // 100ms
  getReviews(id), // 150ms
  getPosts(id), // 100ms
]);
// Total: 150ms (max of all)
```

### 2. Avoid Inline Styles (Use Tailwind)

```typescript
// ❌ WRONG
<div style={{ marginTop: 20, padding: 16 }}>

// ✅ CORRECT
<div className="mt-5 p-4">
```

### 3. Avoid Magic Numbers

```typescript
// ❌ WRONG
if (confidence >= 0.85) { ... }
const items = data.slice(0, 6);

// ✅ CORRECT
const HIGH_CONFIDENCE_THRESHOLD = 0.85;
const MAX_DISPLAYED_ITEMS = 6;

if (confidence >= HIGH_CONFIDENCE_THRESHOLD) { ... }
const items = data.slice(0, MAX_DISPLAYED_ITEMS);
```

---

## 🟢 BEST PRACTICES: Always Do These

### 1. Always Validate UUID Before Database Queries

```typescript
// ✅ CORRECT
const isValidUUID = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

export const getData = cache(async (id: string) => {
  if (!isValidUUID(id)) return null; // Prevents SQL injection
  // ...
});
```

### 2. Always Return null for Failures in Data Functions

```typescript
// ✅ CORRECT - Data functions return null on any failure
export const getData = cache(async (id: string) => {
  if (!isValidUUID(id)) return null;

  const user = await getAuthUser();
  if (!user) return null;

  const hasAccess = await verifyAccess(id, user.id);
  if (!hasAccess) return null;

  return await fetchData(id);
});
```

### 3. Always Use Named Imports for Icons

```typescript
// ✅ CORRECT - Tree-shakeable
import { Star, Heart, Settings } from "lucide-react";
```

---

## 📁 File Organization Rules

### Naming Conventions

| Type           | Convention            | Example               |
| -------------- | --------------------- | --------------------- |
| Components     | PascalCase            | `ReviewCard.tsx`      |
| Files          | kebab-case            | `review-card.tsx`     |
| Server Actions | camelCase + Action    | `approveReviewAction` |
| Data Functions | get/fetch + camelCase | `getReviewData`       |
| Hooks          | use + camelCase       | `useReviewActions`    |
| Types          | PascalCase            | `ReviewData`          |
| Zod Schemas    | camelCase + Schema    | `reviewSchema`        |
| Constants      | SCREAMING_SNAKE       | `MAX_ITEMS`           |

---

## 🌍 i18n Rules

### Translation Keys

```typescript
// ✅ CORRECT - Semantic, nested keys
"reviews": {
  "title": "Reviews",
  "empty": "No reviews yet",
  "actions": {
    "approve": "Approve",
    "reject": "Reject"
  }
}

// ❌ WRONG - Flat, non-semantic keys
"reviewsTitle": "Reviews"
"noReviews": "No reviews yet"
```
