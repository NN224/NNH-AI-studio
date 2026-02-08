# 01: حذف API Routes الميتة

## المشكلة

7 API routes مبنية بالكامل لكن **ولا frontend component بيناديها**.
967 سطر كود بدون فائدة.

---

## الملفات المطلوب حذفها

### 1. `app/api/agent/pending-actions/route.ts` (201 سطر)

- **وظيفته:** GET/POST للـ pending agent actions
- **عدد الاستدعاءات من frontend:** 0
- **السبب:** الـ PendingApprovalsBanner يستخدم server action مش API route
- **الأمر:**

```bash
rm app/api/agent/pending-actions/route.ts
rmdir app/api/agent/pending-actions/  # إذا فاضي
```

### 2. `app/api/agent/stats/route.ts` (143 سطر)

- **وظيفته:** GET لإحصائيات الـ agent
- **عدد الاستدعاءات من frontend:** 0
- **الأمر:**

```bash
rm app/api/agent/stats/route.ts
rmdir app/api/agent/stats/
```

### 3. `app/api/autonomous/actions/route.ts` (99 سطر)

- **وظيفته:** CRUD للـ autonomous actions
- **عدد الاستدعاءات من frontend:** 0
- **الأمر:**

```bash
rm app/api/autonomous/actions/route.ts
```

### 4. `app/api/autonomous/guardrails/route.ts` (176 سطر)

- **وظيفته:** إعدادات الـ guardrails للـ autonomous agent
- **عدد الاستدعاءات من frontend:** 0
- **الأمر:**

```bash
rm app/api/autonomous/guardrails/route.ts
```

### 5. `app/api/autonomous/settings/route.ts` (160 سطر)

- **وظيفته:** إعدادات الـ autonomous system
- **عدد الاستدعاءات من frontend:** 0
- **الأمر:**

```bash
rm app/api/autonomous/settings/route.ts
```

### 6. `app/api/autonomous/trigger/route.ts` (88 سطر)

- **وظيفته:** Manual trigger للـ autonomous check
- **عدد الاستدعاءات من frontend:** 0
- **الأمر:**

```bash
rm app/api/autonomous/trigger/route.ts
```

### 7. `app/api/semantic-search/stats/route.ts` (100 سطر)

- **وظيفته:** إحصائيات الـ semantic search
- **عدد الاستدعاءات من frontend:** 0
- **الأمر:**

```bash
rm app/api/semantic-search/stats/route.ts
rmdir app/api/semantic-search/stats/
```

---

## أمر الحذف الكامل (نسخ ولصق)

```bash
cd /Users/nabel/Projects/nnh-ai-studio

# حذف الملفات
rm app/api/agent/pending-actions/route.ts
rm app/api/agent/stats/route.ts
rm app/api/autonomous/actions/route.ts
rm app/api/autonomous/guardrails/route.ts
rm app/api/autonomous/settings/route.ts
rm app/api/autonomous/trigger/route.ts
rm app/api/semantic-search/stats/route.ts

# حذف المجلدات الفارغة
rmdir app/api/agent/pending-actions/ 2>/dev/null
rmdir app/api/agent/stats/ 2>/dev/null
rmdir app/api/agent/ 2>/dev/null  # بس إذا فاضي
rmdir app/api/autonomous/actions/ 2>/dev/null
rmdir app/api/autonomous/guardrails/ 2>/dev/null
rmdir app/api/autonomous/settings/ 2>/dev/null
rmdir app/api/autonomous/trigger/ 2>/dev/null
rmdir app/api/autonomous/ 2>/dev/null
rmdir app/api/semantic-search/stats/ 2>/dev/null
```

## التحقق بعد الحذف

```bash
# تأكد ما في import مكسور يشير لهاي الـ routes
grep -rn "api/agent/pending-actions\|api/agent/stats\|api/autonomous\|api/semantic-search/stats" --include="*.ts" --include="*.tsx" app/ lib/ components/
```

- [ ] تم الحذف
- [ ] تم التحقق من عدم وجود imports مكسورة
- [ ] `npm run build` ناجح
