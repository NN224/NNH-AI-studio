# NNH AI Studio - AI Agent Instructions

> **This file is automatically read by Claude Code on every session.**

---

## MANDATORY: Read Before ANY Work

**You MUST read documentation in `.ai-docs/` before writing or modifying code.**

```
┌─────────────────────────────────────────────────────────────┐
│  STOP! Before writing ANY code:                             │
│                                                             │
│  1. Read .ai-docs/MEMORY.md   → Owner preferences (Arabic)  │
│  2. Read .ai-docs/SKILL.md    → Tech stack & patterns       │
│  3. Read .ai-docs/RULES.md    → What NOT to do              │
│                                                             │
│  For specific work:                                         │
│  - Database work    → Read SCHEMA.md                        │
│  - Server Actions   → Read ACTIONS.md                       │
│  - API Routes       → Read API_ROUTES.md                    │
│  - Background Jobs  → Read INNGEST_JOBS.md                  │
│  - Tab features     → Read *-tab-design.md                  │
│                                                             │
│  Skipping this step leads to rejected code.                 │
└─────────────────────────────────────────────────────────────┘
```

---

## Quick Reference

| Doc | Purpose |
|-----|---------|
| `.ai-docs/README.md` | Full documentation index |
| `.ai-docs/MEMORY.md` | Owner context (non-technical, Arabic speaker) |
| `.ai-docs/SKILL.md` | Tech stack, commands, architecture |
| `.ai-docs/RULES.md` | Critical rules - violations = rejected code |
| `.ai-docs/SCHEMA.md` | Database: 59 tables, 27 enums |
| `.ai-docs/ACTIONS.md` | Server Actions: 51 files |
| `.ai-docs/PATTERNS.md` | Copy-paste code patterns |

---

## Critical Rules (Summary)

1. **Server-First Architecture** - Use Server Actions, NOT REST API routes
2. **No `any` Type** - Always use proper TypeScript types
3. **Always Validate** - Use Zod schemas with `createSafeAction`
4. **Verify Ownership** - Always check `ctx.helpers.verifyLocationOwnership()`
5. **Use Translations** - No hardcoded strings, use `next-intl`
6. **Parallel Fetching** - Use `Promise.all()` for independent queries

---

## Owner Communication Style

- **Language**: Arabic (Levantine dialect) preferred
- **Level**: Non-technical - explain with simple analogies
- **Style**: Be direct, ask before big decisions
- **Never**: Use technical jargon without explanation

---

## Essential Commands

```bash
pnpm dev           # Development (port 5050)
pnpm build         # Production build
pnpm check-all     # Full validation (lint + types)
pnpm test          # Run tests
```

---

## File Structure

```
.ai-docs/           # Core documentation (21 files)
.context/           # Working docs & file maps (git-ignored)
app/actions/        # Server Actions
app/data/           # Data layer (React cache)
lib/db/schema.ts    # Database schema
lib/inngest/        # Background jobs
components/         # UI components
```

---

_Read `.ai-docs/README.md` for complete documentation._
