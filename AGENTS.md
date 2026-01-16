# AGENTS.md

> **For AI coding agents working on NNH AI Studio.**

## Quick Start

```
📂 .ai-docs/           ← Complete documentation folder
├── README.md          ← Start here
├── SKILL.md           ← Tech stack & overview
├── ARCHITECTURE.md    ← System design
├── RULES.md           ← Do's and Don'ts
├── PATTERNS.md        ← Code examples
├── SCHEMA.md          ← Database reference
├── COMPONENTS.md      ← UI components
└── ACTIONS.md         ← Server Actions
```

## Project Summary

- **Type:** B2B SaaS for Google Business Profile management
- **Stack:** Next.js 14 + TypeScript + Supabase + Drizzle + Inngest
- **Pattern:** Server Actions (not REST API)

## Critical Rules

1. **Use Server Actions** for mutations (`app/actions/*.ts`)
2. **Use Data Layer** for reads (`app/data/*.ts`)
3. **Always validate** with Zod schemas
4. **Always verify ownership** before data access
5. **Never use `any`** type
6. **Never use default exports**

## Key Files

| Purpose               | Location                               |
| --------------------- | -------------------------------------- |
| Server Action factory | `lib/safe-action.ts`                   |
| Database schema       | `lib/db/schema.ts`                     |
| Billing checks        | `lib/billing-gate.ts`                  |
| Inngest jobs          | `lib/inngest/functions/`               |
| Translations          | `messages/en.json`, `messages/ar.json` |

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
