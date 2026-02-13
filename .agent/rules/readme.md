---
trigger: always_on
---

# NNH AI Studio - AI Agent Constitution

> **One folder to rule them all.** This is the single source of truth for all AI agents (Manus, Cursor, Claude, etc.) working on this project.

## 🚀 Quick Start for AI Agents

**Read these files in order to understand the project:**

1.  **[MEMORY.md](./MEMORY.md)** - **READ FIRST.** Understand the owner's preferences and communication style.
2.  **[SKILL.md](./SKILL.md)** - Project overview, tech stack, and development workflow.
3.  **[RULES.md](./RULES.md)** - Critical rules (Do's and Don'ts).
4.  **[TODO.md](./TODO.md)** - Current tasks and what to work on next.
5.  **[ARCHITECTURE.md](./ARCHITECTURE.md)** - System design and data flow.
6.  **[PATTERNS.md](./PATTERNS.md)** - Code patterns and copy-paste examples.
7.  **[SCHEMA.md](./SCHEMA.md)** - Database structure.

---

## 📋 Project Summary

| Field         | Value                                               |
| ------------- | --------------------------------------------------- |
| **Name**      | NNH AI Studio                                       |
| **Type**      | B2B SaaS Platform                                   |
| **Purpose**   | AI-powered Google Business Profile Management       |
| **Framework** | Next.js 14 (App Router)                             |
| **Database**  | PostgreSQL (Supabase + Drizzle)                     |
| **AI Models** | Gemini 2.0 Flash (primary), Claude Haiku (fallback) |
| **i18n**      | English + Arabic (next-intl)                        |

---

## 📁 Constitution Directory Structure

All documentation is consolidated here. **Do not look for documentation elsewhere.**

```text
.ai-docs/
├── README.md        # This entry point
├── MEMORY.md        # Owner preferences & project context
├── SKILL.md         # Development guide & tech stack
├── RULES.md         # Critical coding & security rules
├── TODO.md          # Current tasks & roadmap
├── ARCHITECTURE.md  # System design
├── PATTERNS.md      # Reusable code patterns
├── SCHEMA.md        # Database schema
├── ACTIONS.md       # Server Actions reference
└── COMPONENTS.md    # UI Components guide
```

---

## ⚡ Essential Commands

```bash
pnpm dev          # Development server (port 5050)
pnpm build        # Production build
pnpm test         # Run all tests
pnpm check-all    # Full validation (lint + types)
```

---

_Last updated: Jan 28, 2026_
