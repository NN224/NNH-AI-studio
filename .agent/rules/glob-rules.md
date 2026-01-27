---
trigger: always_on
glob_patterns:
  - "app/actions/**"
  - "app/data/**"
  - "components/**"
  - "lib/db/**"
  - "lib/inngest/**"
---

# Glob Rules - NNH AI Studio

> Folder-specific rules that apply automatically based on file location.

## app/actions/\*\* (Server Actions)

**MUST:**

- Use `createSafeAction` from `lib/safe-action.ts`
- Validate with Zod schemas from `lib/validations/`
- Verify ownership using `ctx.helpers.verifyOwnership()`
- Return `ActionState<T>` type
- Use `"use server"` directive

**MUST NOT:**

- Create REST API routes for CRUD
- Use `any` type
- Skip validation
- Trust client input

**Reference:** `.ai-docs/ACTIONS.md` + `.ai-docs/PATTERNS.md`

**Documentation Links Rule:**
When creating new Server Actions, add JSDoc comments:

```typescript
/**
 * Server Action for [purpose]
 *
 * @see .ai-docs/ACTIONS.md - Server Action pattern
 * @see .ai-docs/PATTERNS.md - Code examples
 * @see .ai-docs/RULES.md - Critical rules
 */
export const myAction = createSafeAction(...);
```

## app/data/\*\* (Data Layer)

**MUST:**

- Use `cache()` from React
- Validate UUID before queries
- Check auth with `getAuthUser()`
- Verify ownership
- Use `Promise.all()` for parallel fetching
- Return `null` on any failure

**Reference:** `.ai-docs/PATTERNS.md` (Data Layer Pattern)

**Documentation Links Rule:**
When creating new data functions, add JSDoc comments:

```typescript
/**
 * Fetches [data description] for a location
 *
 * @see .ai-docs/PATTERNS.md - Data Layer pattern
 * @see .ai-docs/RULES.md - Critical rules
 */
export const getData = cache(async (id: string) => { ... });
```

## components/\*\* (UI Components)

**MUST:**

- Use Shadcn/ui components from `components/ui/`
- Use Tailwind CSS v4.1 (no inline styles)
- Use translations from `messages/en.json` and `messages/ar.json`
- Use `lucide-react` for icons
- Named exports only (no default exports)

**Reference:** `.ai-docs/COMPONENTS.md` + `.ai-docs/PATTERNS.md`

**Documentation Links Rule:**
When creating new components, add JSDoc comments:

```typescript
/**
 * [Component name] - [purpose]
 *
 * @see .ai-docs/COMPONENTS.md - UI component guide
 * @see .ai-docs/PATTERNS.md - Code examples
 */
export function MyComponent() { ... }
```

## lib/db/\*\* (Database)

**MUST:**

- Use Drizzle ORM
- Reference `lib/db/schema.ts` as source of truth
- Follow ownership chain: `profiles → google_accounts → locations → reviews`
- Use RLS policies for security

**Reference:** `.ai-docs/SCHEMA.md` + `.ai-docs/ARCHITECTURE.md`

**Documentation Links Rule:**
When creating new database queries, add JSDoc comments:

```typescript
/**
 * [Query description]
 *
 * @see .ai-docs/SCHEMA.md - Database reference
 * @see .ai-docs/ARCHITECTURE.md - System design
 */
export const myQuery = async (...) => { ... };
```

## lib/inngest/\*\* (Background Jobs)

**MUST:**

- Use Inngest v3
- Follow fan-out architecture pattern
- Use concurrency limits
- Use step caching

**Reference:** `.ai-docs/ARCHITECTURE.md` (Background Jobs section)

**Documentation Links Rule:**
When creating new Inngest functions, add JSDoc comments:

```typescript
/**
 * [Job description] - Inngest background job
 *
 * @see .ai-docs/ARCHITECTURE.md - Background Jobs section
 * @see .ai-docs/PATTERNS.md - Inngest job pattern
 */
export const myJob = inngest.createFunction(...);
```
