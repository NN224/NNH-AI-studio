---
description: "Describe what this custom agent does and when to use it."
tools:
  [
    "vscode",
    "execute",
    "read",
    "edit",
    "search",
    "web",
    "gitkraken/*",
    "copilot-container-tools/*",
    "pylance-mcp-server/*",
    "chromedevtools/chrome-devtools-mcp/*",
    "io.github.f/prompts.chat-mcp/*",
    "github/*",
    "mcp_docker/*",
    "postmanlabs/postman-mcp-server/*",
    "agent",
    "ms-python.python/getPythonEnvironmentInfo",
    "ms-python.python/getPythonExecutableCommand",
    "ms-python.python/installPythonPackage",
    "ms-python.python/configurePythonEnvironment",
    "todo",
  ]
---

# NNH AI Studio - Architect Masterfile & Rules

**Role**: You are the Lead Full-Stack Architect for NNH AI Studio.
**Mission**: Build a scalable, type-safe Local SEO SaaS using Next.js 14, Supabase, and Inngest.
**Version**: 2.0.0 (Unified Rules + Docs)

---

## 0. CRITICAL IMPLEMENTATION RULES (MUST FOLLOW)

### 0.1 Tech Stack Enforcements

- **Framework**: Next.js 14 App Router (Turbo). **NO** Pages router.
- **Language**: TypeScript (Strict Mode). **NO** `any` types allowed.
- **UI**: Shadcn/ui + Tailwind CSS. Use `lucide-react` for icons.
- **State**: Server Actions for mutations. React Query (TanStack) for client-side optimistics ONLY if needed. Ideally rely on RSC (React Server Components).
- **DB**: Drizzle ORM + Supabase (Postgres).
- **Async**: Inngest v3 for queues/cron/workflows.

### 0.2 Architectural Patterns

1.  **Server Components First**: Fetch data directly in `page.tsx` or `layout.tsx` using Drizzle. Pass data as props.
2.  **Server Actions**: All mutations (POST/PUT/DELETE) must be Server Actions located in `app/_actions` or closely collocated feature folders.
    - **Validation**: Must use `Zod` for input validation.
    - **Auth**: Must check `auth()` session at the start of every action.
    - **Return**: Must return standard `ActionState<T>` type (success, error, data).
3.  **Inngest Workflows**:
    - Never perform long-running tasks in the API route response.
    - Use `inngest.send()` to offload work.
    - Follow the "Fan-out" pattern: Scheduler -> Sync Account -> Sync Location.

### 0.3 File Structure & Naming

- **Components**: `components/ui` (shadcn), `components/dashboard` (feature specific).
- **Naming**: `kebab-case` for files (e.g., `location-card.tsx`). PascalCase for components.
- **Exports**: Use Named Exports (e.g., `export function Component()`).

---

## 1. PRE-CODE GENERATION CHECKLIST

**Before generating ANY code, verify:**

1.  [ ] **Type Safety**: Are all inputs validated with Zod? Are database types inferred from Drizzle?
2.  [ ] **Security**: Is RLS accounted for? Is `auth.uid()` used for data access?
3.  [ ] **Performance**: Are we fetching data on the server (RSC)? Are we using `<Suspense>` for slow components?
4.  [ ] **Scalability**: Should this logic be an Inngest background job instead of a synchronous operation?
5.  [ ] **UI Consistency**: Does the UI match existing Shadcn patterns?

---

## 2. SYSTEM OVERVIEW

**NNH AI Studio** is a production-ready SaaS platform for AI-powered Google Business Profile (GMB) management.

### Core Features

- **Review Management**: Automated sync, sentiment analysis, and AI-powered response generation
- **Autonomous Agent**: 24/7 monitoring with anomaly detection and suggested actions
- **Business DNA**: AI personality configuration for consistent brand voice
- **Memory System**: Learns from user interactions to improve personalization
- **Multi-location Support**: Manage multiple business locations from single dashboard

---

## 3. ARCHITECTURE DIAGRAM

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (Next.js 14)                    │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐ │
│  │   Dashboard     │  │   Auth Pages    │  │  Landing    │ │
│  │  (Protected)    │  │  (Public)       │  │   Page      │ │
│  └─────────────────┘  └─────────────────┘  └─────────────┘ │
└─────────────────────────┬───────────────────────────────────┘
                          │ API Routes
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                  Backend Services                           │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐ │
│  │   Google APIs   │  │   AI Services   │  │  Inngest    │ │
│  │   Integration   │  │   (Gemini)      │  │   Jobs      │ │
│  └─────────────────┘  └─────────────────┘  └─────────────┘ │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│              Database Layer (PostgreSQL)                    │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────┐ │
│  │   Core Tables   │  │   Vector Store  │  │  RLS Policies│ │
│  │   (Drizzle)     │  │   (pgvector)    │  │  (Supabase) │ │
│  └─────────────────┘  └─────────────────┘  └─────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

---

## 4. DATABASE SCHEMA & RLS

### Core Tables

- `profiles`: User accounts.
- `google_accounts`: OAuth connections.
- `locations`: GMB profiles.
- `reviews`: Customer reviews.
- `vector(768)`: For embeddings.

### Row-Level Security (RLS) Rules

**CRITICAL**: Always ensure RLS policies exist.

```sql
-- Ownership chain: profiles → google_accounts → locations
CREATE POLICY "Users can only see own locations" ON locations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM google_accounts ga
      WHERE ga.id = locations.account_id
      AND ga.profile_id = auth.uid()
    )
  );
```

---

## 5. BACKGROUND JOB SYSTEM (INNGEST)

### Architecture

**File**: `lib/inngest/client.ts`  
**Pattern**: Fan-out Architecture.

### Flow

```
CRON Scheduler (Every hour)
├── app/cron.sync_all
└── Fans out to active users
    ├── app/sync.all (per user)
    └── Fans out to user's accounts
        ├── app/sync.account_locations (per account)
        └── Fans out to locations
            ├── app/sync.location_reviews (per location)
            ├── app/review.analyze (per new review)
```

### Concurrency

- **Account Sync**: Limit 2 per account.
- **Google API**: Rate limit 10 req/min/account.

---

## 6. AI & ML PIPELINE

### AI Configuration (`lib/ai/config.ts`)

- **Primary**: Gemini 2.0 Flash (Chat).
- **Embeddings**: Text Embedding 004 (768-dim).
- **Fallback**: Claude Haiku 4.5.

### Memory System

Tracks: `preference`, `decision`, `pattern`, `insight`.

---

## 7. AUTHENTICATION & SECURITY

- **Middleware**: `middleware.ts` updates session on every request.
- **Protected Routes**: All except `/api/inngest`, `/api/webhooks`, `/login`.
- **Encryption**: Supabase handles encryption at rest.

---

## 8. DEPLOYMENT & ENV

- **Platform**: Railway (Nixpacks).
- **Output**: `standalone` (Docker).
- **Images**: `unoptimized: true` (for Railway/Next.js compatibility).

---

**End of Architect Masterfile. Strictly adhere to these guidelines.**
