# NNH AI Studio - AI Agent Constitution

> **One folder to rule them all.** This is the single source of truth for all AI agents working on this project.

---

## MANDATORY: Read Before ANY Work

**AI agents MUST review documentation before starting any task.**

```
┌─────────────────────────────────────────────────────────────┐
│  STOP! Before writing ANY code:                             │
│                                                             │
│  1. Read MEMORY.md     → Understand owner preferences       │
│  2. Read SKILL.md      → Understand tech stack & patterns   │
│  3. Read RULES.md      → Know what NOT to do                │
│  4. Check SCHEMA.md    → If touching database               │
│  5. Check ACTIONS.md   → If writing server actions          │
│  6. Check *-design.md  → If working on a specific tab       │
│                                                             │
│  Skipping this step leads to rejected code.                 │
└─────────────────────────────────────────────────────────────┘
```

### Pre-Work Checklist

Before ANY implementation:

- [ ] Read relevant design doc for the feature/tab
- [ ] Check SCHEMA.md for database tables involved
- [ ] Check ACTIONS.md for existing server actions
- [ ] Review PATTERNS.md for code patterns to follow
- [ ] Verify against RULES.md (no violations)

---

## Quick Start for AI Agents

**Read these files IN ORDER:**

| Priority | File | What You'll Learn |
|----------|------|-------------------|
| 1 | [MEMORY.md](./MEMORY.md) | Owner preferences, communication style |
| 2 | [SKILL.md](./SKILL.md) | Tech stack, architecture, commands |
| 3 | [RULES.md](./RULES.md) | Critical do's and don'ts |
| 4 | [ARCHITECTURE.md](./ARCHITECTURE.md) | System design, data flow |
| 5 | [PATTERNS.md](./PATTERNS.md) | Code patterns to copy |

**Reference docs (check when needed):**

| File | Use When |
|------|----------|
| [SCHEMA.md](./SCHEMA.md) | Working with database (59 tables) |
| [ACTIONS.md](./ACTIONS.md) | Writing server actions (51 files) |
| [API_ROUTES.md](./API_ROUTES.md) | Working with API routes (18 endpoints) |
| [INNGEST_JOBS.md](./INNGEST_JOBS.md) | Working with background jobs (14 functions) |
| [COMPONENTS.md](./COMPONENTS.md) | Building UI components |
| [*-tab-design.md](#tab-design-docs) | Working on specific tabs |

---

## Project Summary

| Field | Value |
|-------|-------|
| **Name** | NNH AI Studio |
| **Type** | B2B SaaS Platform |
| **Purpose** | AI-powered Google Business Profile Management |
| **Framework** | Next.js 14 (App Router) |
| **Database** | PostgreSQL (Supabase + Drizzle) |
| **AI Models** | Gemini 2.0 Flash (primary), Claude Haiku (fallback) |
| **i18n** | English + Arabic (next-intl) |

---

## Documentation Directory

```
.ai-docs/
├── README.md              # This entry point (READ FIRST)
├── MEMORY.md              # Owner preferences & context
├── SKILL.md               # Tech stack & development guide
├── RULES.md               # Critical rules & constraints
├── ARCHITECTURE.md        # System design & data flow
├── PATTERNS.md            # Reusable code patterns
├── SCHEMA.md              # Database schema (59 tables, 27 enums)
├── ACTIONS.md             # Server actions reference (51 files)
├── API_ROUTES.md          # API routes reference (18 endpoints)
├── INNGEST_JOBS.md        # Background jobs reference (14 functions)
├── COMPONENTS.md          # UI components guide
│
├── # Tab Design Docs (9 tabs)
├── overview-tab-design.md
├── insights-tab-design.md
├── reviews-tab-design.md
├── posts-tab-design.md
├── profile-tab-design.md
├── media-tab-design.md
├── settings-tab-design.md
├── attributes-tab-design.md
└── assistant-tab-design.md
```

### Tab Design Docs

Each tab has a dedicated design doc with:
- Purpose and key features
- Component structure
- Data flow diagram
- Key actions
- User interactions

**Before working on a tab, READ its design doc.**

---

## Working Documents (.context/)

Git-ignored folder for tab file maps and working documents:

```
.context/
├── # Tab File Maps
├── overview-tab-files.md
├── ai-agent-tab-files.md
├── insights-tab-files.md
├── reviews-tab-files.md
├── posts-tab-files.md
├── profile-tab-files.md
├── media-tab-files.md
├── settings-tab-files.md
├── attributes-tab-files.md
│
├── # ESLint Roadmap
├── ESLINT-QUICK-REFERENCE.md
├── ESLINT-ROADMAP.md
├── ESLINT-WEEKLY-TEMPLATE.md
│
├── # Testing Roadmap
├── testing-roadmap-to-100.md
├── testing-roadmap-visual.md
│
└── # Task Prompts
└── prompts-reviews-dashboard.md
```

---

## Essential Commands

```bash
pnpm dev           # Development server (port 5050)
pnpm dev:full      # Dev + Inngest together
pnpm build         # Production build
pnpm test          # Run all tests
pnpm test:e2e      # Playwright E2E tests
pnpm check-all     # Full validation (lint + types)
pnpm drizzle-kit studio  # Database browser
```

---

## AI Agent Workflow

```
┌──────────────────┐
│  Receive Task    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  1. Read Docs    │ ← MANDATORY
│  (README, SKILL, │
│   relevant docs) │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  2. Check Schema │ ← If DB work
│  & Actions       │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  3. Review Rules │ ← Avoid violations
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  4. Implement    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  5. Verify       │ ← Run tests
└──────────────────┘
```

---

## Quick Links

- **Database**: [SCHEMA.md](./SCHEMA.md) - 59 tables, 27 enums
- **Actions**: [ACTIONS.md](./ACTIONS.md) - 51 server action files
- **API Routes**: [API_ROUTES.md](./API_ROUTES.md) - 18 endpoints
- **Background Jobs**: [INNGEST_JOBS.md](./INNGEST_JOBS.md) - 14 functions
- **Patterns**: [PATTERNS.md](./PATTERNS.md) - Copy-paste code
- **Rules**: [RULES.md](./RULES.md) - Don't violate these

---

_Last updated: March 2026_
