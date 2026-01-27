---
name: nnh-ai-studio
description: NNH AI Studio project-specific knowledge. Always loaded when working on NNH AI Studio codebase.
triggers:
  - "NNH", "GMB", "Google Business", "reviews"
  - "Server Action", "createSafeAction", "Drizzle"
  - "Inngest", "background job", "sync"
---

# NNH AI Studio Skill

## 📚 Primary Documentation (ALWAYS READ FIRST)

**Location:** `.ai-docs/` folder

| File              | Purpose                       | When to Read                      |
| ----------------- | ----------------------------- | --------------------------------- |
| `README.md`       | Project overview & navigation | **ALWAYS FIRST**                  |
| `SKILL.md`        | Tech stack & architecture     | Before any code changes           |
| `ARCHITECTURE.md` | System design & data flow     | When understanding system         |
| `RULES.md`        | Do's and Don'ts               | **CRITICAL - Read before coding** |
| `PATTERNS.md`     | Code patterns with examples   | When implementing features        |
| `SCHEMA.md`       | Database reference            | When working with DB              |
| `COMPONENTS.md`   | UI component guide            | When building UI                  |
| `ACTIONS.md`      | Server Actions reference      | When creating actions             |

## 🔗 Integration with Antigravity Kit Agents

When Antigravity Kit agents are invoked, they MUST reference `.ai-docs/`:

- **frontend-specialist** → Use `.ai-docs/COMPONENTS.md` + `PATTERNS.md`
- **backend-specialist** → Use `.ai-docs/ACTIONS.md` + `PATTERNS.md` + `RULES.md`
- **database-architect** → Use `.ai-docs/SCHEMA.md` + `ARCHITECTURE.md`
- **security-auditor** → Use `.ai-docs/RULES.md` security section
- **test-engineer** → Use `.ai-docs/PATTERNS.md` testing patterns

## 🚨 Critical Rules (from .ai-docs/RULES.md)

1. **Never use REST API** - Use Server Actions only
2. **Never use `any` type** - TypeScript strict mode
3. **Never skip validation** - Always use Zod
4. **Never trust client input** - Always verify ownership
5. **Never use default exports** - Named exports only
6. **Never hardcode strings** - Use translations (next-intl)

## 📁 Directory Structure Rules

```
app/
├── (dashboard)/          # Protected routes
├── actions/              # Server Actions (mutations) - "use server"
├── data/                 # Data functions (reads) - React cache()
└── api/                  # Webhooks & external integrations ONLY

lib/
├── db/schema.ts          # Database schema (source of truth)
├── safe-action.ts        # Server Action factory
├── billing-gate.ts       # Plan restrictions
└── validations/          # Zod schemas

components/
├── ui/                   # Shadcn/ui primitives
└── dashboard/            # Dashboard-specific
```

## 🔧 Tech Stack

- **Framework:** Next.js 14 (App Router only)
- **Language:** TypeScript (strict mode)
- **Database:** PostgreSQL via Supabase + Drizzle ORM
- **Background Jobs:** Inngest v3
- **UI:** Shadcn/ui + Tailwind CSS v4.1
- **AI Models:** Gemini 2.0 Flash (primary), Claude Haiku (fallback)
- **i18n:** next-intl (English + Arabic)

## 🎯 Code Patterns (Quick Reference)

### Server Action Pattern

```typescript
export const myAction = createSafeAction(schema, async (input, ctx) => {
  await ctx.helpers.verifyOwnership(input.id);
  return await ctx.db.update(...);
});
```

### Data Layer Pattern

```typescript
export const getData = cache(async (id: string) => {
  if (!isValidUUID(id)) return null;
  // ... auth, ownership, parallel fetch
});
```

## 📖 See Also

- [.ai-docs/README.md](../../.ai-docs/README.md) - Complete documentation
- [.ai-docs/RULES.md](../../.ai-docs/RULES.md) - Critical rules
- [.ai-docs/PATTERNS.md](../../.ai-docs/PATTERNS.md) - Code examples
