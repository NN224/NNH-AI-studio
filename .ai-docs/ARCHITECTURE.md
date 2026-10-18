# Architecture Deep Dive

## System Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐              │
│  │ Server Components│  │Client Components│  │   Static Assets │              │
│  │ (RSC - No JS)    │  │ ("use client")  │  │ (Images, Fonts) │              │
│  └────────┬─────────┘  └────────┬────────┘  └─────────────────┘              │
│           │                     │                                            │
│           ▼                     ▼                                            │
├─────────────────────────────────────────────────────────────────────────────┤
│                            SERVER LAYER                                      │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                        Next.js App Router                            │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │    │
│  │  │  app/data/   │  │ app/actions/ │  │   app/api/   │               │    │
│  │  │ (Cached Read)│  │ (Mutations)  │  │ (Webhooks)   │               │    │
│  │  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘               │    │
│  └─────────┼─────────────────┼─────────────────┼───────────────────────┘    │
│            │                 │                 │                             │
│            ▼                 ▼                 ▼                             │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                    lib/safe-action.ts                                │    │
│  │              (Auth + Validation + Error Handling)                    │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                    │                                         │
├────────────────────────────────────┼────────────────────────────────────────┤
│                              DATA LAYER                                      │
│                                    ▼                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                       Drizzle ORM                                    │    │
│  │                    lib/db/schema.ts                                  │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                    │                                         │
│                                    ▼                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                  PostgreSQL (Supabase)                               │    │
│  │                 Row Level Security (RLS)                             │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                           BACKGROUND LAYER                                   │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                         Inngest v3                                   │    │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐    │    │
│  │  │ Sync Jobs  │  │  AI Jobs   │  │ Notify Jobs│  │ Cleanup    │    │    │
│  │  └────────────┘  └────────────┘  └────────────┘  └────────────┘    │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                           EXTERNAL SERVICES                                  │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐            │
│  │ Google API │  │  Gemini AI │  │   Stripe   │  │  SendGrid  │            │
│  │ (GMB Data) │  │ (Generate) │  │ (Payments) │  │  (Emails)  │            │
│  └────────────┘  └────────────┘  └────────────┘  └────────────┘            │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow Patterns

### Pattern 1: Page Load (Server Component)

```
User visits /dashboard/locations/[id]
           │
           ▼
┌─────────────────────────────────┐
│  page.tsx (Server Component)    │
│  - Receives params.id           │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  app/data/overview.ts           │
│  - getDailyBriefData(id)        │
│  - Uses React cache()           │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  Validation & Auth              │
│  - isValidUUID(id)              │
│  - getAuthUser()                │
│  - verifyOwnership()            │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  Parallel Fetch                 │
│  Promise.all([                  │
│    getStats(),                  │
│    getDrafts(),                 │
│    getPosts(),                  │
│  ])                             │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  Return to Server Component     │
│  <OverviewClient data={data} /> │
└─────────────────────────────────┘
```

### Pattern 2: User Action (Server Action)

```
User clicks "Approve" button
           │
           ▼
┌─────────────────────────────────┐
│  Client Component               │
│  onClick={() => approve(id)}    │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  Server Action                  │
│  approveReviewAction({ id })    │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  createSafeAction (lib/)        │
│  1. Auth check (getUser)        │
│  2. Zod validation              │
│  3. Generate requestId          │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  Handler Function               │
│  - verifyOwnership()            │
│  - db.update()                  │
│  - triggerEvent() (optional)    │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  Return ActionState<T>          │
│  { success, data, error, ... }  │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  Client handles response        │
│  - Show toast                   │
│  - Update UI (optimistic)       │
│  - Refresh data                 │
└─────────────────────────────────┘
```

### Pattern 3: Background Job (Inngest)

```
Trigger: CRON or Event
           │
           ▼
┌─────────────────────────────────┐
│  sync_all_users (CRON daily)    │
│  - Fetch all active users       │
│  - Fan out to per-user jobs     │
└────────────┬────────────────────┘
             │
             ▼ (for each user)
┌─────────────────────────────────┐
│  sync.user                      │
│  - Fetch user's accounts        │
│  - Fan out to per-account       │
└────────────┬────────────────────┘
             │
             ▼ (for each account)
┌─────────────────────────────────┐
│  sync.account                   │
│  - Refresh OAuth tokens         │
│  - Fetch locations list         │
│  - Fan out to per-location      │
└────────────┬────────────────────┘
             │
             ▼ (for each location)
┌─────────────────────────────────┐
│  sync.location_reviews          │
│  - Call Google API              │
│  - Upsert reviews               │
│  - Generate AI drafts           │
└─────────────────────────────────┘
```

---

## Database Design

### Ownership Chain (Critical for Security)

```
profiles (Supabase Auth)
    │
    │ profileId
    ▼
google_accounts
    │
    │ accountId
    ▼
locations
    │
    │ locationId
    ▼
reviews ──────► review_drafts
    │
    │ locationId
    ▼
suggested_posts
```

**Rule:** Every query must validate this chain before returning data.

### Key Tables

```sql
-- User profile (synced from Supabase Auth)
profiles
├── id (uuid, PK) ──── matches auth.users.id
├── email
├── full_name
├── avatar_url
├── subscription_tier (free|starter|pro|agency)
├── subscription_status (active|canceled|past_due)
└── created_at, updated_at

-- Linked Google account
google_accounts
├── id (uuid, PK)
├── profile_id (FK → profiles) ◄── ownership link
├── google_email
├── access_token (encrypted)
├── refresh_token (encrypted)
├── token_expires_at
└── connection_status (connected|disconnected|expired)

-- Business location (from Google)
locations
├── id (uuid, PK)
├── account_id (FK → google_accounts) ◄── ownership link
├── google_location_id (from Google API)
├── name
├── address
├── phone
├── website
├── primary_category
├── settings (JSONB - auto-reply rules, etc.)
└── last_synced_at

-- Customer review
reviews
├── id (uuid, PK)
├── location_id (FK → locations) ◄── ownership link
├── google_review_id
├── reviewer_name
├── rating (1-5)
├── comment
├── reply (our response)
├── replied_at
├── sentiment (positive|neutral|negative)
└── created_at

-- AI-generated draft reply
review_drafts
├── id (uuid, PK)
├── review_id (FK → reviews)
├── location_id (FK → locations)
├── draft_reply
├── confidence (0.0-1.0)
├── status (pending|approved|rejected|edited)
└── approved_at

-- AI-suggested post
suggested_posts
├── id (uuid, PK)
├── location_id (FK → locations)
├── title
├── content
├── image_prompt
├── topic_type (STANDARD|EVENT|OFFER|ALERT)
├── status (pending|approved|rejected|published)
└── scheduled_for

-- Business personality profile
business_dna
├── id (uuid, PK)
├── location_id (FK → locations)
├── voice_tone (formal|casual|friendly|witty|empathetic)
├── language_style (modern|traditional|direct)
├── key_phrases (text[])
├── avoid_phrases (text[])
├── custom_instructions
└── version
```

### Indexes Strategy

```sql
-- Ownership lookups (used in every query)
CREATE INDEX idx_google_accounts_profile ON google_accounts(profile_id);
CREATE INDEX idx_locations_account ON locations(account_id);
CREATE INDEX idx_reviews_location ON reviews(location_id);

-- Filtering & sorting
CREATE INDEX idx_reviews_location_created ON reviews(location_id, created_at DESC);
CREATE INDEX idx_reviews_location_status ON reviews(location_id, status);
CREATE INDEX idx_drafts_location_status ON review_drafts(location_id, status);

-- Full-text search
CREATE INDEX idx_reviews_fts ON reviews USING GIN(search_vector);
```

---

## Authentication Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                      User clicks "Sign in with Google"          │
└────────────────────────────────┬────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  Supabase Auth redirects to Google OAuth                        │
│  - Requests: email, profile, business.manage scope              │
└────────────────────────────────┬────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  User approves, Google returns tokens                           │
│  - Access token (for API calls)                                 │
│  - Refresh token (for renewal)                                  │
└────────────────────────────────┬────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  Supabase Auth Callback                                         │
│  1. Creates/updates auth.users record                           │
│  2. Triggers database function to sync profiles table           │
│  3. Sets session cookie                                         │
└────────────────────────────────┬────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│  App Callback (/auth/callback)                                  │
│  1. Extracts Google tokens from provider_token                  │
│  2. Creates/updates google_accounts record                      │
│  3. Triggers initial location sync                              │
│  4. Redirects to /dashboard                                     │
└─────────────────────────────────────────────────────────────────┘
```

---

## Billing Architecture

### Plan Check Flow

```
User requests AI feature
          │
          ▼
┌─────────────────────────────────┐
│  Server Action                  │
│  generateAIReply(input)         │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  requirePlan(userId, "starter") │
│  from lib/billing-gate.ts       │
└────────────┬────────────────────┘
             │
             ▼
┌─────────────────────────────────┐
│  Check profiles.subscription_*  │
│  - subscription_tier            │
│  - subscription_status          │
└────────────┬────────────────────┘
             │
      ┌──────┴──────┐
      │             │
      ▼             ▼
┌──────────┐  ┌──────────────────┐
│ Has Plan │  │ Missing Plan     │
│ Continue │  │ Throw Error:     │
│          │  │ FeatureNotAvail  │
└──────────┘  │ - code           │
              │ - requiredPlan   │
              │ - currentPlan    │
              └──────────────────┘
```

### Stripe Integration

```
┌─────────────────────────────────────────────────────────────────┐
│                    Stripe Checkout Flow                         │
└─────────────────────────────────────────────────────────────────┘

1. User clicks "Upgrade"
   └─► createCheckoutSession() Server Action
       └─► Stripe creates checkout session
           └─► Redirect to Stripe hosted page

2. User completes payment
   └─► Stripe sends webhook: checkout.session.completed
       └─► /api/webhooks/stripe handler
           └─► Update profiles.subscription_tier
               └─► Send confirmation email

3. Subscription renews (monthly)
   └─► Stripe sends webhook: invoice.paid
       └─► Update subscription_status = 'active'

4. Payment fails
   └─► Stripe sends webhook: invoice.payment_failed
       └─► Update subscription_status = 'past_due'
           └─► Send reminder email
```

---

## AI Integration

### Gemini (Primary)

```typescript
// lib/ai/gemini.ts
const model = AI_CONFIG.chatModel; // Claude Haiku 5.5 via lib/ai/config.ts

// Review reply generation
const prompt = buildReviewReplyPrompt({
  review,
  businessDna,
  previousReplies,
});

const response = await gemini.generateContent(prompt);
```

### Claude (Fallback)

```typescript
// lib/ai/claude.ts
const model = "claude-haiku-4-5";

// Used when Gemini fails or for specific tasks
const response = await anthropic.messages.create({
  model,
  messages: [{ role: "user", content: prompt }],
});
```

### Embeddings (Semantic Search)

```typescript
// lib/ai/embeddings.ts
const model = "text-embedding-004";
const dimensions = 768;

// Generate embedding for review text
const embedding = await generateEmbedding(text);

// Store in PostgreSQL with pgvector
await db.insert(reviews).values({
  ...reviewData,
  embedding,
});

// Semantic search
const similar = await db.execute(sql`
  SELECT * FROM reviews
  ORDER BY embedding <=> ${queryEmbedding}
  LIMIT 10
`);
```

---

## AI Agent System

### Agent Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         AI Agent                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                   Semantic Router                        │    │
│  │  Classifies user intent → Routes to specialist          │    │
│  └────────────────────────────┬────────────────────────────┘    │
│                               │                                  │
│         ┌─────────────────────┼─────────────────────┐           │
│         ▼                     ▼                     ▼           │
│  ┌────────────┐       ┌────────────┐       ┌────────────┐      │
│  │  Reviews   │       │   Posts    │       │ Analytics  │      │
│  │ Specialist │       │ Specialist │       │ Specialist │      │
│  └──────┬─────┘       └──────┬─────┘       └──────┬─────┘      │
│         │                    │                    │             │
│         └────────────────────┼────────────────────┘             │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                      Tool Executor                       │    │
│  │  get_reviews, reply_to_review, create_post, etc.        │    │
│  └─────────────────────────────────────────────────────────┘    │
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                   Agent Actions                          │    │
│  │  Pending approvals, guardrails, execution               │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

### Tool Categories

| Category | Tools |
|----------|-------|
| Reviews | `get_recent_reviews`, `search_reviews_semantically`, `reply_to_review`, `analyze_review_patterns` |
| Posts | `create_post`, `execute_post` |
| Analytics | `get_performance_metrics`, `get_rating_trend`, `compare_periods` |
| Profile | `get_location_health`, `get_business_info` |
| Memory | `remember_fact`, `recall_facts` |
| Notifications | `send_notification` |

### Guardrails

```typescript
// Agent action flow with guardrails
const action = {
  type: "reply_review",
  status: "pending",  // Requires approval
  payload: { reviewId, reply },
};

// Guardrail rules
const rules = [
  { type: "auto_approve", condition: { confidence: ">0.9" } },
  { type: "require_approval", condition: { rating: "<3" } },
  { type: "block", condition: { containsPII: true } },
];
```

---

## Business Memory System

### Memory Types

```typescript
type MemoryType = "fact" | "preference" | "instruction" | "context";
type MemorySource = "explicit" | "inferred" | "learned";

// Examples
{ type: "fact", content: "We are closed on Sundays" }
{ type: "preference", content: "Always mention free parking" }
{ type: "instruction", content: "Never offer discounts" }
{ type: "context", content: "Recently renovated in 2025" }
```

### Memory Injection

```typescript
// lib/ai/memory/memory-injector.ts
const memories = await getRelevantMemories(locationId, query);

const prompt = `
${systemPrompt}

## Business Context
${memories.map(m => `- ${m.content}`).join('\n')}

## User Query
${query}
`;
```

### Learning from Edits

```typescript
// When user edits AI reply
await recordLearnedPattern({
  locationId,
  originalText: aiDraft,
  editedText: userEdited,
  patternType: "tone_adjustment",
});

// Patterns influence future generations
const patterns = await getLearnedPatterns(locationId);
```

---

## Caching Strategy

### React cache() - Request Deduplication

```typescript
// Same request, multiple components call this
export const getData = cache(async (id: string) => {
  console.log("Fetching..."); // Logs once per request
  return await db.query(...);
});
```

### Inngest Step Caching

```typescript
// Background job with cached steps
const data = await step.run("fetch-data", async () => {
  // If job retries, this won't re-run if already succeeded
  return await fetchFromAPI();
});
```

### Future: Redis/Upstash

Currently not implemented but planned for:

- Rate limiting state
- Session caching
- Real-time features

---

## Error Handling

### ActionState Pattern

```typescript
// All Server Actions return this shape
type ActionState<T> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  requestId?: string; // For debugging
  code?: string; // Machine-readable error code
  requiredPlan?: string;
};

// Client handling
const result = await someAction(data);

if (!result.success) {
  if (result.code === "PLAN_REQUIRED") {
    showUpgradeModal(result.requiredPlan);
  } else {
    toast.error(result.error);
  }
}
```

### Error Codes

| Code                 | Meaning               | Client Action      |
| -------------------- | --------------------- | ------------------ |
| `UNAUTHORIZED`       | Not logged in         | Redirect to login  |
| `FORBIDDEN`          | No access to resource | Show error         |
| `PLAN_REQUIRED`      | Feature needs upgrade | Show upgrade modal |
| `VALIDATION_ERROR`   | Invalid input         | Highlight fields   |
| `RATE_LIMITED`       | Too many requests     | Show cooldown      |
| `EXTERNAL_API_ERROR` | Google/Stripe failed  | Retry later        |

---

## Security Layers

```
┌─────────────────────────────────────────────────────────────────┐
│ Layer 1: Edge (Middleware)                                      │
│ - Route protection (/dashboard/* requires auth)                 │
│ - Rate limiting (planned)                                       │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│ Layer 2: Server Action (createSafeAction)                       │
│ - Authentication check (getUser)                                │
│ - Input validation (Zod)                                        │
│ - Request logging (requestId)                                   │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│ Layer 3: Business Logic (Handler)                               │
│ - Ownership verification (ctx.helpers)                          │
│ - Plan restrictions (billing-gate)                              │
│ - Business rule validation                                      │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│ Layer 4: Database (PostgreSQL + RLS)                            │
│ - Row Level Security policies                                   │
│ - Foreign key constraints                                       │
│ - Check constraints                                             │
└─────────────────────────────────────────────────────────────────┘
```

---

_See [PATTERNS.md](./PATTERNS.md) for implementation examples._
