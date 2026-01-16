# NNH AI Studio - AI Agent Documentation

> **One folder to rule them all** - Everything an AI agent needs to understand this project.

## 🚀 Quick Start for AI Agents

**Read these files in order:**

1. **[SKILL.md](./SKILL.md)** - Project overview & tech stack
2. **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System design & data flow
3. **[RULES.md](./RULES.md)** - What to do and what NOT to do
4. **[PATTERNS.md](./PATTERNS.md)** - Code patterns with examples
5. **[SCHEMA.md](./SCHEMA.md)** - Database tables & relationships
6. **[COMPONENTS.md](./COMPONENTS.md)** - UI component guide
7. **[ACTIONS.md](./ACTIONS.md)** - Server Actions reference

---

## 📋 Project Summary

| Field               | Value                                               |
| ------------------- | --------------------------------------------------- |
| **Name**            | NNH AI Studio                                       |
| **Type**            | B2B SaaS Platform                                   |
| **Purpose**         | AI-powered Google Business Profile Management       |
| **Framework**       | Next.js 14 (App Router)                             |
| **Language**        | TypeScript (strict mode)                            |
| **Database**        | PostgreSQL via Supabase + Drizzle ORM               |
| **Auth**            | Supabase Auth (Google OAuth)                        |
| **Background Jobs** | Inngest v3                                          |
| **UI**              | Shadcn/ui + Tailwind CSS v4.1                       |
| **AI Models**       | Gemini 2.0 Flash (primary), Claude Haiku (fallback) |
| **i18n**            | English + Arabic (next-intl)                        |

---

## 🏗️ Architecture at a Glance

```
┌─────────────────────────────────────────────────────────────┐
│                    Next.js 14 App Router                     │
├─────────────────────────────────────────────────────────────┤
│  Server Components        │    Client Components            │
│  (Data fetching)          │    ("use client" - interactivity)│
├─────────────────────────────────────────────────────────────┤
│                     Server Actions                           │
│               app/actions/*.ts ("use server")                │
├─────────────────────────────────────────────────────────────┤
│                      Data Layer                              │
│              app/data/*.ts (React cache())                   │
├─────────────────────────────────────────────────────────────┤
│                     Drizzle ORM                              │
│                   lib/db/schema.ts                           │
├─────────────────────────────────────────────────────────────┤
│              PostgreSQL (Supabase + RLS)                     │
└─────────────────────────────────────────────────────────────┘
```

**Key Principle:** NO REST API for CRUD. Use Server Actions instead.

---

## 📁 Directory Structure

```
app/
├── (dashboard)/          # Protected routes
│   └── dashboard/        # Main dashboard
├── actions/              # Server Actions (mutations)
├── data/                 # Data functions (cached reads)
└── api/                  # Webhooks & external integrations ONLY

lib/
├── db/schema.ts          # Database schema (source of truth)
├── safe-action.ts        # Server Action factory
├── billing-gate.ts       # Plan restrictions
├── inngest/              # Background jobs
└── validations/          # Zod schemas

components/
├── ui/                   # Shadcn/ui primitives
├── dashboard/            # Dashboard-specific
└── shared/               # Reusable components
```

---

## ⚡ Quick Commands

```bash
pnpm dev          # Development server (port 5050)
pnpm dev:full     # Dev + Inngest together
pnpm build        # Production build
pnpm test         # Run tests
pnpm lint         # ESLint
pnpm type-check   # TypeScript check
```

---

## 🔑 Core Concepts

### 1. Server Actions (Not REST API)

```typescript
// ✅ Correct - Use createSafeAction
export const updateReview = createSafeAction(schema, async (input, ctx) => {
  // ctx provides: user, db, helpers, requestId
});

// ❌ Wrong - Don't create API routes for CRUD
// app/api/reviews/route.ts
```

### 2. Data Layer (Cached Reads)

```typescript
// ✅ Correct - Use React cache()
export const getData = cache(async (id: string) => {
  // Validates, checks auth, fetches in parallel
});
```

### 3. Ownership Chain

```
profiles → google_accounts → locations → reviews
```

Every query must verify this chain.

### 4. Plan Tiers

```typescript
type PlanId = "free" | "starter" | "pro" | "agency";
```

---

## 🚨 Critical Rules

1. **Never use `any` type** - TypeScript strict mode
2. **Never skip validation** - Always use Zod
3. **Never trust client input** - Verify ownership
4. **Never use default exports** - Named exports only
5. **Never hardcode strings** - Use translation keys
6. **Never fetch in useEffect** - Fetch in Server Components

---

## 📚 File-by-File Guide

| When you need...        | Read this file                       |
| ----------------------- | ------------------------------------ |
| Project overview        | [SKILL.md](./SKILL.md)               |
| System design decisions | [ARCHITECTURE.md](./ARCHITECTURE.md) |
| Do's and Don'ts         | [RULES.md](./RULES.md)               |
| Code examples           | [PATTERNS.md](./PATTERNS.md)         |
| Database structure      | [SCHEMA.md](./SCHEMA.md)             |
| UI components           | [COMPONENTS.md](./COMPONENTS.md)     |
| Server Actions          | [ACTIONS.md](./ACTIONS.md)           |

---

## 🔗 Related Files in Project

- `/CLAUDE.md` - Claude Code specific instructions
- `/MEMORY.md` - Owner preferences & communication style
- `/docs/CURRENT_STATE.md` - Current project status

---

_Last updated: January 2026_
