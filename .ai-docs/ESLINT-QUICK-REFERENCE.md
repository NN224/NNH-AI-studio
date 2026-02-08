# ⚡ ESLint Quick Reference

Quick commands for daily ESLint work.

---

## 🎯 Daily Commands

### Check Status

```bash
# Quick baseline check
pnpm lint:baseline

# Full lint (takes 2-3 minutes)
pnpm run lint

# Lint specific folder
pnpm run lint app/actions/

# Lint specific file
pnpm run lint app/actions/auth.ts
```

### Count Warnings by Type

```bash
# Count no-floating-promises
pnpm run lint 2>&1 | grep "no-floating-promises" | wc -l

# Count no-misused-promises
pnpm run lint 2>&1 | grep "no-misused-promises" | wc -l

# Count strict-boolean-expressions
pnpm run lint 2>&1 | grep "strict-boolean-expressions" | wc -l

# Count no-explicit-any
pnpm run lint 2>&1 | grep "no-explicit-any" | wc -l

# Count explicit-function-return-type
pnpm run lint 2>&1 | grep "explicit-function-return-type" | wc -l
```

### Find Files with Specific Warning

```bash
# Find files with floating promises
pnpm run lint 2>&1 | grep "no-floating-promises" -B 1 | grep "^/" | sort | uniq

# Find files with boolean issues
pnpm run lint 2>&1 | grep "strict-boolean" -B 1 | grep "^/" | sort | uniq

# Find files with any type
pnpm run lint 2>&1 | grep "no-explicit-any" -B 1 | grep "^/" | sort | uniq
```

---

## 🛠️ Fix Commands

### Auto-fix

```bash
# Auto-fix entire project (use with caution!)
pnpm run lint --fix

# Auto-fix specific folder
pnpm run lint app/actions/ --fix

# Auto-fix specific file
pnpm run lint app/actions/auth.ts --fix
```

### Manual Fix Workflow

```bash
# 1. See warnings in a file
pnpm run lint app/actions/auth.ts

# 2. Open and fix the file in your editor

# 3. Check if fixed
pnpm run lint app/actions/auth.ts

# 4. Check baseline
pnpm lint:baseline
```

---

## 📊 Progress Tracking

### Check Overall Progress

```bash
# Current status
pnpm lint:baseline

# Total warnings
pnpm run lint 2>&1 | grep "✖.*warnings"

# Save full report
pnpm run lint > eslint-report.txt 2>&1
```

### Update Baseline After Fixes

```bash
# After you've reduced warnings
pnpm lint:update-baseline

# Commit the update
git add scripts/eslint-baseline.json
git commit -m "chore: update ESLint baseline"
```

---

## 🎯 Priority-Based Workflows

### Priority 1: Fix Critical Issues

```bash
# Find floating promises
pnpm run lint 2>&1 | grep "no-floating-promises" -B 1 | grep "^/"

# Fix in actions first
pnpm run lint app/actions/ --fix

# Check console errors
pnpm run lint 2>&1 | grep "no-console" | grep " error "
```

### Priority 2: Fix Type Safety

```bash
# Find strict boolean issues
pnpm run lint 2>&1 | grep "strict-boolean" -B 1 | grep "^/"

# Use bulk fix script
node scripts/fix-boolean-strict.py

# Find any types
pnpm run lint 2>&1 | grep "no-explicit-any" -B 1 | grep "^/"
```

### Priority 3: Fix Code Quality

```bash
# Find missing return types
pnpm run lint 2>&1 | grep "explicit-function-return-type" -B 1 | grep "^/"

# Use auto-add script
node scripts/auto-add-return-types.mjs

# Find unused vars
pnpm run lint 2>&1 | grep "no-unused-vars" -B 1 | grep "^/"
```

---

## 📈 Weekly Progress Check

```bash
# Monday: Check starting point
pnpm lint:baseline > week-start.txt

# During week: Fix warnings
pnpm run lint app/actions/ --fix
pnpm run lint components/ --fix

# Friday: Check progress
pnpm lint:baseline > week-end.txt
diff week-start.txt week-end.txt

# Update baseline
pnpm lint:update-baseline
```

---

## 🚨 Common Fixes

### Fix: no-floating-promises

```typescript
// Before
someAsyncFunction();

// After
await someAsyncFunction();
// OR
void someAsyncFunction();
```

### Fix: no-misused-promises

```typescript
// Before
<Button onClick={async () => await save()} />

// After
<Button onClick={() => { void save(); }} />
```

### Fix: strict-boolean-expressions

```typescript
// Before
if (user) {
}

// After
if (user !== null && user !== undefined) {
}
```

### Fix: no-console

```typescript
// Before
console.log("info");

// After
import { logInfo } from "@/lib/logger/newrelic";
logInfo("info");
```

### Fix: explicit-function-return-type

```typescript
// Before
function getUser(id: string) {}

// After
function getUser(id: string): Promise<User | null> {}
```

---

## 🔥 Bulk Operations (Advanced)

### Fix All Warnings in a Folder Tree

```bash
# Fix all in app/
find app -name "*.ts" -o -name "*.tsx" | while read file; do
  pnpm run lint "$file" --fix
done

# Check result
pnpm lint:baseline
```

### Generate Report by Warning Type

```bash
# Create summary
echo "ESLint Summary - $(date)" > summary.txt
echo "Total: $(pnpm run lint 2>&1 | grep '✖' | awk '{print $2}')" >> summary.txt
echo "Floating Promises: $(pnpm run lint 2>&1 | grep 'no-floating-promises' | wc -l)" >> summary.txt
echo "Misused Promises: $(pnpm run lint 2>&1 | grep 'no-misused-promises' | wc -l)" >> summary.txt
echo "Strict Boolean: $(pnpm run lint 2>&1 | grep 'strict-boolean' | wc -l)" >> summary.txt
cat summary.txt
```

---

## ⚙️ Configuration Quick Reference

### Baseline File

`scripts/eslint-baseline.json` - Current warning count

### Config File

`eslint.config.mjs` - ESLint rules

### Scripts Location

`scripts/` - Bulk fix scripts

---

## 💡 Pro Tips

1. **Fix incrementally** - Don't try to fix everything at once
2. **Use --fix carefully** - Always review changes
3. **Update baseline often** - After every 50-100 fixes
4. **Focus on one folder** - Easier to review PRs
5. **Run baseline check** - Before every commit

---

## 🚫 What to Avoid

❌ `eslint-disable` comments
❌ Fixing all files at once
❌ Committing without baseline check
❌ Ignoring failed baseline check

---

**Last Updated:** 2026-02-04
