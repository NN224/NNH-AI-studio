---
description: "AI coding assistant for NNH AI Studio - a Local SEO SaaS platform"
tools:
  [
    "vscode",
    "execute",
    "read",
    "edit",
    "search",
    "web",
    "github/*",
    "agent",
    "todo",
  ]
---

# NNH AI Studio - GitHub Copilot Agent

> **📂 Full documentation: `.ai-docs/` folder**

## Project Overview

NNH AI Studio is a B2B SaaS platform for AI-powered Google Business Profile management.

## Quick Start

Read `.ai-docs/README.md` for complete documentation including:

| File              | Purpose                            |
| ----------------- | ---------------------------------- |
| `SKILL.md`        | Tech stack & architecture overview |
| `ARCHITECTURE.md` | System design & data flow          |
| `RULES.md`        | Do's and Don'ts                    |
| `PATTERNS.md`     | Code patterns with examples        |
| `SCHEMA.md`       | Database reference                 |
| `COMPONENTS.md`   | UI component guide                 |
| `ACTIONS.md`      | Server Actions reference           |

## Critical Rules

1. **Use Server Actions** for mutations (`app/actions/*.ts`)
2. **Use Data Layer** for reads (`app/data/*.ts`)
3. **Use `createSafeAction`** factory from `lib/safe-action.ts`
4. **Always validate** with Zod schemas
5. **Always verify ownership** before data access
6. **Never use `any`** type
7. **Never use default exports**

## Tech Stack

- Next.js 14 (App Router)
- TypeScript (strict)
- Supabase + Drizzle ORM
- Inngest v3
- Shadcn/ui + Tailwind

## Commands

```bash
pnpm dev          # Development (port 5050)
pnpm build        # Production build
pnpm test         # Run tests
pnpm lint         # ESLint
pnpm type-check   # TypeScript
```

---

**Full documentation:** `.ai-docs/README.md`
