# 🗺️ ESLint Warnings Roadmap (3-Month Plan)

**Created:** 2026-02-04
**Current Status:** ✅ 0 Errors | ⚠️ 3,240 Warnings
**Target:** Reduce to <500 warnings by 2026-05-04

---

## 📊 Current Baseline

```json
{
  "errors": 0,        ✅ FIXED!
  "warnings": 3240,   ⚠️ TO BE REDUCED
  "baseline": "scripts/eslint-baseline.json"
}
```

**Protection:** Baseline system prevents new warnings ✅

---

## 🎯 3-Month Roadmap Overview

| Month       | Target | Focus                     | Warnings Reduction |
| ----------- | ------ | ------------------------- | ------------------ |
| **Month 1** | 2,700  | Critical (Priority 1)     | -540               |
| **Month 2** | 1,700  | Type Safety (Priority 2)  | -1,000             |
| **Month 3** | 500    | Code Quality (Priority 3) | -1,200             |

---

## 🔴 Priority 1: Critical Issues (Month 1)

**Goal:** 3,240 → 2,700 warnings (-540)
**Timeline:** 2026-02-04 to 2026-03-04
**Severity:** 🚨 HIGH - Can cause runtime bugs!

### Warning Types

#### 1. `@typescript-eslint/no-floating-promises` (~300 warnings)

**Risk:** Promises not awaited = silent failures

**How to find:**

```bash
pnpm run lint 2>&1 | grep "no-floating-promises" -B 1 | grep "^/" | sort | uniq
```

**How to fix:**

```typescript
// ❌ Bad
someAsyncFunction();

// ✅ Good
await someAsyncFunction();

// ✅ Also good (if you don't need the result)
void someAsyncFunction();

// ✅ Also good (with error handling)
someAsyncFunction().catch(logError);
```

**Auto-fix command:**

```bash
# Fix one folder at a time
pnpm run lint app/actions/ --fix
```

#### 2. `@typescript-eslint/no-misused-promises` (~200 warnings)

**Risk:** Promises in wrong places (event handlers, conditions)

**How to find:**

```bash
pnpm run lint 2>&1 | grep "no-misused-promises" -B 1 | grep "^/" | sort | uniq
```

**How to fix:**

```typescript
// ❌ Bad - Promise in onClick
<Button onClick={async () => await save()} />

// ✅ Good - Wrap in void function
<Button onClick={() => { void save(); }} />

// ❌ Bad - Promise in condition
if (asyncCheck()) { }

// ✅ Good - Await first
const result = await asyncCheck();
if (result) { }
```

#### 3. `no-console` in production code (~40 warnings)

**Risk:** Console statements leak to production

**How to find:**

```bash
pnpm run lint 2>&1 | grep "no-console" | grep " error " -B 1
```

**How to fix:**

```typescript
// ❌ Bad
console.log("Debug info");
console.error("Error:", err);

// ✅ Good - Use logger
import { logInfo, logError } from "@/lib/logger/newrelic";
logInfo("Debug info");
logError("Error:", err);
```

### Weekly Targets - Month 1

| Week   | Target Warnings | Tasks                                    |
| ------ | --------------- | ---------------------------------------- |
| Week 1 | 3,090 (-150)    | Fix no-floating-promises in app/actions/ |
| Week 2 | 2,940 (-150)    | Fix no-floating-promises in components/  |
| Week 3 | 2,790 (-150)    | Fix no-misused-promises in app/          |
| Week 4 | 2,700 (-90)     | Fix remaining critical + update baseline |

---

## 🟡 Priority 2: Type Safety (Month 2)

**Goal:** 2,700 → 1,700 warnings (-1,000)
**Timeline:** 2026-03-04 to 2026-04-04
**Severity:** 🟡 MEDIUM - Prevents bugs, improves maintainability

### Warning Types

#### 1. `@typescript-eslint/strict-boolean-expressions` (~700 warnings)

**Risk:** Unclear null/undefined handling

**How to find:**

```bash
pnpm run lint 2>&1 | grep "strict-boolean-expressions" -B 1 | grep "^/" | sort | uniq
```

**How to fix:**

```typescript
// ❌ Bad - Implicit null check
if (user) {
}

// ✅ Good - Explicit null check
if (user !== null && user !== undefined) {
}

// ❌ Bad - String in condition
if (user.name) {
}

// ✅ Good - Explicit check
if (user.name !== null && user.name !== undefined && user.name !== "") {
}
```

**Bulk fix script:**

```bash
# Use the existing script
node scripts/fix-boolean-strict.py
```

#### 2. `@typescript-eslint/no-explicit-any` (~300 warnings)

**Risk:** Loses type safety

**How to find:**

```bash
pnpm run lint 2>&1 | grep "no-explicit-any" -B 1 | grep "^/" | sort | uniq
```

**How to fix:**

```typescript
// ❌ Bad
function process(data: any) {}

// ✅ Good - Use unknown and narrow
function process(data: unknown) {
  if (typeof data === "string") {
    // TypeScript knows data is string here
  }
}

// ✅ Better - Use proper type
interface UserData {
  id: string;
  name: string;
}
function process(data: UserData) {}
```

### Weekly Targets - Month 2

| Week   | Target Warnings | Tasks                                 |
| ------ | --------------- | ------------------------------------- |
| Week 1 | 2,450 (-250)    | Fix strict-boolean in app/actions/    |
| Week 2 | 2,200 (-250)    | Fix strict-boolean in components/     |
| Week 3 | 1,950 (-250)    | Fix strict-boolean in lib/            |
| Week 4 | 1,700 (-250)    | Fix no-explicit-any + update baseline |

---

## 🟢 Priority 3: Code Quality (Month 3)

**Goal:** 1,700 → 500 warnings (-1,200)
**Timeline:** 2026-04-04 to 2026-05-04
**Severity:** 🟢 LOW - Code quality improvements

### Warning Types

#### 1. `@typescript-eslint/explicit-function-return-type` (~1,000 warnings)

**Risk:** Low - But improves code clarity

**How to find:**

```bash
pnpm run lint 2>&1 | grep "explicit-function-return-type" -B 1 | grep "^/" | sort | uniq
```

**How to fix:**

```typescript
// ❌ Bad - Missing return type
function getUser(id: string) {
  return db.users.find(id);
}

// ✅ Good - Explicit return type
function getUser(id: string): Promise<User | null> {
  return db.users.find(id);
}
```

**Bulk fix script:**

```bash
# Use the existing script
node scripts/auto-add-return-types.mjs
```

#### 2. `@typescript-eslint/no-unused-vars` (~200 warnings)

**Risk:** Low - Dead code

**How to fix:**

```typescript
// ❌ Bad - Unused variable
const unused = getValue();

// ✅ Good - Remove it
// (deleted)

// ✅ Also good - Prefix with _ if intentionally unused
const _unused = getValue();
```

### Weekly Targets - Month 3

| Week   | Target Warnings | Tasks                              |
| ------ | --------------- | ---------------------------------- |
| Week 1 | 1,400 (-300)    | Add return types to app/           |
| Week 2 | 1,100 (-300)    | Add return types to components/    |
| Week 3 | 800 (-300)      | Add return types to lib/           |
| Week 4 | 500 (-300)      | Remove unused vars + final cleanup |

---

## 🛠️ Tools & Scripts

### Daily Commands

```bash
# Check baseline status
pnpm lint:baseline

# Run full lint
pnpm run lint

# Fix auto-fixable issues in a folder
pnpm run lint app/actions/ --fix

# Count specific warning type
pnpm run lint 2>&1 | grep "no-floating-promises" | wc -l
```

### When You Reduce Warnings

```bash
# After fixing warnings
pnpm lint:baseline  # Should show reduction

# Update baseline
pnpm lint:update-baseline

# Commit the improvement
git add scripts/eslint-baseline.json
git commit -m "chore: reduce ESLint warnings by N"
```

### Batch Fix Scripts (Use with caution!)

Located in `scripts/`:

- `auto-add-return-types.mjs` - Adds return types
- `fix-boolean-strict.py` - Fixes boolean expressions
- `bulk-fix-eslint.py` - Generic fixer
- `comprehensive-fixer.mjs` - Multi-rule fixer

**⚠️ Warning:** Always review changes before committing!

---

## 📈 Progress Tracking

### Weekly Check-in Template

```markdown
## Week X Progress Report

**Date:** YYYY-MM-DD
**Starting Warnings:** X,XXX
**Ending Warnings:** X,XXX
**Reduced:** -XXX

### What was fixed:

- [ ] Fixed no-floating-promises in app/actions/
- [ ] Fixed no-misused-promises in components/
- [ ] Updated baseline

### Blockers:

- None / [List any issues]

### Next week:

- [ ] Target: X,XXX warnings
- [ ] Focus: [Area to work on]
```

### Monthly Milestones

- [ ] **End of Month 1:** ≤2,700 warnings (Target: 2026-03-04)
- [ ] **End of Month 2:** ≤1,700 warnings (Target: 2026-04-04)
- [ ] **End of Month 3:** ≤500 warnings (Target: 2026-05-04)

---

## 🎯 Success Criteria

### Month 1 (Critical)

- ✅ All `no-floating-promises` in app/actions/ fixed
- ✅ All `no-misused-promises` in event handlers fixed
- ✅ All `no-console` errors replaced with logger
- ✅ Warning count: ≤2,700

### Month 2 (Type Safety)

- ✅ All `strict-boolean-expressions` in app/ fixed
- ✅ 80% of `no-explicit-any` fixed
- ✅ Warning count: ≤1,700

### Month 3 (Code Quality)

- ✅ All public functions have return types
- ✅ All unused variables removed
- ✅ Warning count: ≤500

---

## 🚫 What NOT to Do

❌ **Don't suppress warnings with comments**

```typescript
// eslint-disable-next-line @typescript-eslint/no-floating-promises
asyncFunction(); // ❌ BAD!
```

❌ **Don't fix all warnings at once**

- Leads to merge conflicts
- Hard to review
- Risk of breaking changes

❌ **Don't ignore the baseline**

- If baseline check fails, fix it or update it
- Don't commit new warnings

---

## ✅ Best Practices

### 1. Fix by Folder, Not by Warning Type

```bash
# ✅ Good - Fix all warnings in one folder
pnpm run lint app/actions/auth.ts --fix

# ❌ Bad - Fix one type everywhere
# (Creates huge diffs across many files)
```

### 2. Review Before Committing

```bash
git diff  # Always review changes
git add -p  # Stage changes interactively
```

### 3. Update Baseline Regularly

```bash
# After every 50-100 warnings fixed
pnpm lint:update-baseline
git add scripts/eslint-baseline.json
git commit -m "chore: update ESLint baseline (-100 warnings)"
```

---

## 📚 Resources

- [TypeScript ESLint Rules](https://typescript-eslint.io/rules/)
- [ESLint Config](./eslint.config.mjs)
- [Baseline System](../scripts/eslint-baseline.json)
- [Fix Scripts](../scripts/)

---

## 📞 Need Help?

If you get stuck:

1. Check the [TypeScript ESLint docs](https://typescript-eslint.io/)
2. Review similar fixes in git history: `git log --grep="eslint"`
3. Ask the team in #code-quality channel

---

**Remember:** The goal isn't perfection, it's **gradual improvement** while **preventing regression**! 🎯
