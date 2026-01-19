# Codebase Cleanup Plan

I have analyzed the project using `knip` and verified the findings manually. Below is a safe cleanup plan to remove unused code and dependencies.

## 1. Remove Unused Files

These files are not imported or used anywhere in the project.

- `app/(dashboard)/dashboard/locations/[id]/insights/_components/rank-tracking/add-keyword-dialog.tsx`
- `app/actions/overview.ts` (and its exclusive functions like `approveReviewDraft`, `rejectReviewDraft`)
- `lib/errors.ts` (Only used by `overview.ts`)

**Action:** Delete these files.

## 2. Remove Unused Dependencies

The following packages are listed as dependencies but are not used in the code.

**production dependencies:**

- `tw-animate-css`
- `zustand`

**devDependencies:**

- `@types/google.maps`
- `@types/html2canvas`
- `@types/jspdf`
- `@vitest/coverage-v8`
- `vitest`
- `@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser`, `@typescript-eslint/types`

**Action:** Run the following command:

```bash
pnpm remove tw-animate-css zustand @types/google.maps @types/html2canvas @types/jspdf @vitest/coverage-v8 vitest @typescript-eslint/eslint-plugin @typescript-eslint/parser @typescript-eslint/types
```

_(Note: `lint-staged` and `tailwindcss` were flagged but skipped as they are often used by config files/husky which analysis tools might miss.)_

## 3. Remove Unused Exports

I identified a re-export that is defined but never used by consumers.

**File:** `app/(dashboard)/dashboard/locations/[id]/_components/index.ts`

**Before:**

```typescript
export { CompactFooter } from "./compact-footer";
export { SystemStatus } from "./system-status";
export type { LocationBasicInfo } from "@/app/data/locations";
```

**After:**

```typescript
export { CompactFooter } from "./compact-footer";
export type { LocationBasicInfo } from "@/app/data/locations";
```

## 4. Next Steps (Phase 2)

There are ~350 other potential unused exports found (e.g., in `app/actions/analytics.ts` and `app/actions/admin/alerts.ts`). These require deeper manual verification as they might be server actions called dynamically or by client components in ways static analysis missed. I recommend starting with the safe changes above.
