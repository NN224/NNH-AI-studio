# 🚀 Quick Reference - Testing Commands

## ⚡ **السريع (30 ثانية)**

```bash
./scripts/testing/test-quick.sh
```

## 📋 **الفحوصات الفردية**

| Command                  | الوصف              | المدة  |
| ------------------------ | ------------------ | ------ |
| `pnpm check:types`       | فحص TypeScript     | 10-30s |
| `pnpm check:lint`        | فحص جودة الكود     | 20-40s |
| `pnpm check:unit`        | Unit tests         | 30-60s |
| `pnpm check:integration` | Integration tests  | 1-2m   |
| `pnpm check:e2e`         | E2E tests          | 2-5m   |
| `pnpm check:db`          | Database integrity | 5-10s  |

## 🎯 **الفحوصات الشاملة**

| Command               | متى تستخدمه    | المدة |
| --------------------- | -------------- | ----- |
| `pnpm check:fast`     | أثناء التطوير  | 2-3m  |
| `pnpm check:skip-e2e` | قبل Push       | 3-5m  |
| `pnpm check:all`      | قبل النشر      | 5-10m |
| `pnpm pre-deploy`     | قبل Production | 5-10m |

## 🔧 **الأوامر الإضافية**

```bash
# Type checking
pnpm type-check
pnpm tsc --noEmit

# Linting
pnpm lint
pnpm lint --fix

# Unit tests
pnpm test
pnpm test:watch
pnpm test:coverage

# Integration tests
pnpm test:integration

# E2E tests
pnpm test:e2e
pnpm test:e2e:headed
pnpm test:e2e:install

# Database
pnpm health:check
pnpm drizzle-kit studio

# Build
pnpm build
pnpm clean && pnpm build
```

## 📊 **التقارير**

```bash
# شوف آخر تقرير
cat .test-results/master-report.json

# شوف coverage تفصيلي
open coverage/lcov-report/index.html
```

## 🔄 **Workflow السريع**

### **التطوير اليومي:**

```bash
# 1. اشتغل
code .

# 2. كل 30 دقيقة
pnpm check:fast

# 3. قبل الـ commit
git add .
git commit -m "✅ Add feature X"
```

### **قبل النشر:**

```bash
# 1. فحص كامل
pnpm pre-deploy

# 2. إذا نجح
git push origin main

# 3. Deploy
railway up
```

## 🆘 **Troubleshooting**

```bash
# Type errors?
pnpm tsc --noEmit

# Lint errors?
pnpm lint --fix

# Test failures?
pnpm test:watch

# Database issues?
pnpm health:check
pnpm drizzle-kit studio

# Build issues?
pnpm clean && pnpm build
```

## 📈 **معايير النجاح**

```
✅ Type Check: 0 errors
✅ Lint: 0 errors
✅ Tests: 100% pass
✅ Coverage: > 80%
✅ Build: Success
```

---

**💡 Tip:** احفظ هذا الملف عشان ترجعله دايماً!
