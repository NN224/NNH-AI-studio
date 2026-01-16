# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 📚 Complete AI Documentation

**For comprehensive project documentation, see `.ai-docs/` folder:**

| File                                        | Purpose                            |
| ------------------------------------------- | ---------------------------------- |
| [README.md](.ai-docs/README.md)             | Start here - overview & navigation |
| [SKILL.md](.ai-docs/SKILL.md)               | Tech stack & architecture          |
| [ARCHITECTURE.md](.ai-docs/ARCHITECTURE.md) | System design & data flow          |
| [RULES.md](.ai-docs/RULES.md)               | Do's and Don'ts                    |
| [PATTERNS.md](.ai-docs/PATTERNS.md)         | Code patterns with examples        |
| [SCHEMA.md](.ai-docs/SCHEMA.md)             | Database reference                 |
| [COMPONENTS.md](.ai-docs/COMPONENTS.md)     | UI component guide                 |
| [ACTIONS.md](.ai-docs/ACTIONS.md)           | Server Actions reference           |

## IMPORTANT: First Steps

1. **Read `.ai-docs/README.md`** - Complete project documentation
2. **Read MEMORY.md** - Owner preferences and communication style
3. **Check docs/CURRENT_STATE.md** - Current project status
4. **Run `git status`** - See any uncommitted work

## Owner Context

- **Non-technical** - No coding experience
- **Language**: Arabic preferred, explain with real-life examples
- **Current Priority**: Fixing existing problems before new features
- **Decision-maker**: Ask before making significant changes

## Project Overview

NNH AI Studio is a SaaS platform for AI-powered Google Business Profile (GMB) management. Built with Next.js 14 App Router, Supabase, and Inngest.

## Commands

```bash
# Development
pnpm dev                    # Start dev server on port 5050
pnpm dev:full              # Dev server + Inngest together
pnpm inngest               # Start Inngest CLI alone

# Build & Production
pnpm build                 # Production build (includes env validation)
pnpm start                 # Start production server

# Testing
pnpm test                  # Run all unit/integration tests
pnpm test:unit             # Unit tests only
pnpm test:integration      # Integration tests (120s timeout)
pnpm test:watch            # Watch mode
pnpm test:coverage         # With coverage report
pnpm test:e2e              # Playwright E2E tests
pnpm test:e2e:golden       # Critical path E2E only

# Quality Checks
pnpm lint                  # ESLint
pnpm type-check            # TypeScript checking
pnpm validate:system       # lint + type-check + test
pnpm audit                 # Pre-deploy audit
pnpm check-all             # type-check + audit
```

## Tech Stack

- **Framework**: Next.js 14 (App Router only, NO Pages router)
- **Language**: TypeScript strict mode (NO `any` types)
- **UI**: Shadcn/ui + Tailwind CSS v4.1 + Lucide icons
- **Database**: PostgreSQL via Supabase with Drizzle ORM
- **Background Jobs**: Inngest v3
- **Auth**: Supabase Auth (Google OAuth)
- **AI**: Gemini 2.0 Flash (primary), Claude Haiku 4.5 (fallback)
- **Embeddings**: Google Text Embedding 004 (768 dimensions)
- **Package Manager**: pnpm (v8+)
- **Node**: >=20.0.0

## Architecture

### Server-First Pattern

- **React Server Components (RSC)**: Fetch data directly in `page.tsx`/`layout.tsx`
- **Server Actions**: All mutations via `"use server"` in `app/actions/`
- **No client state for data**: Zustand only for agent UI state

### Directory Structure

```
app/
├── (dashboard)/          # Protected routes
│   └── dashboard/        # Main dashboard sections
├── api/                  # API routes
├── actions/              # Server Actions (mutations)
└── auth/, login/, etc.   # Auth pages

lib/
├── db/                   # Drizzle schema & queries
├── ai/                   # AI integrations & tools
├── inngest/              # Background job definitions
├── supabase/             # Supabase client utilities
└── validations/          # Zod schemas

components/
├── ui/                   # Shadcn/ui components
├── dashboard/            # Dashboard-specific
└── [feature]/            # Feature-specific components
```

### Server Actions Pattern

All actions must:

1. Use Zod for input validation
2. Check auth session at start
3. Return `ActionState<T>` type:

```typescript
type ActionState<T> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  code?: string;
  requiredPlan?: string;
};
```

### Database & RLS

Ownership chain enforced via Row-Level Security:

```
profiles → google_accounts → locations → reviews
```

Always ensure RLS policies exist when adding tables.

### Inngest Background Jobs

Fan-out architecture:

```
CRON Scheduler → sync_all
└── Per user → sync.all
    └── Per account → sync.account_locations
        └── Per location → sync.location_reviews
```

Concurrency limits:

- Account sync: 2 per account
- Google API: 10 req/min/account

## Code Conventions

- **Files**: `kebab-case.tsx` for components
- **Components**: PascalCase, Named exports
- **Exports**: Use `export function Component()` not default exports
- **Validation**: Zod schemas in `lib/validations/`
- **Icons**: `lucide-react` only

## Security

- Run Snyk code scan for new first-party code
- Fix any security issues found
- Rescan after fixes to verify resolution

## i18n

Translations in `messages/en.json` and `messages/ar.json`. Uses `next-intl`.

## Development Philosophy

### Frontend

- **لا تكتفي بـ "شغال"** - دائماً فكر كيف نجعله أفضل للعميل
- **كن مبتكراً** - اقترح تحسينات حتى لو الشيء جيد
- **فكر بالمنافسين** - ما الذي يميزنا؟ كيف نكون أفضل؟
- **تجربة المستخدم أولاً** - كل تفصيلة مهمة

### Backend

- **إذا وجدت شيء جيد يمكن جعله ممتاز** - أخبر المالك واقترح التحسين
- **فكر بالمدى البعيد** - كود مستدام وقابل للتوسع
- **الأداء مهم** - optimize where it matters

### Golden Rule

> "Good is not enough when better is possible"
