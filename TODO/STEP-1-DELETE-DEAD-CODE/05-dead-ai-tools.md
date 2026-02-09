# 05: حذف AI Tools بدون Backend

## المشكلة

3 مجموعات tools مسجلة بالـ chat route بس الـ backend حقتها اتحذف (بالخطوات السابقة).
هاي الأدوات رح ترجع errors لو الـ AI حاول يستخدمها.

---

## الملفات المطلوب حذفها

### 1. `lib/ai/tools/autonomous.ts`

- **أدواته:** get_pending_agent_actions, approve_agent_action, reject_agent_action + 3 ثانيين
- **ليش يتحذف:** الـ autonomous system كامل اتحذف بخطوة 04
- **بدون الـ backend:** ما رح يكون في pending actions بالـ database

### 2. `lib/ai/tools/predictions.ts`

- **أدواته:** get_predictions, get_risk_assessment + 1
- **ليش يتحذف:** prediction service + inngest function اتحذفوا
- **بدون الـ backend:** ما رح يكون في predictions بالـ database

### 3. `lib/ai/tools/competitors.ts`

- **أدواته:** search_competitors, add_competitor + 2
- **ليش يتحذف:** competitive module + inngest function اتحذفوا
- **بدون الـ backend:** ما في competitor sync يملي الـ database

---

## أمر الحذف

```bash
cd /Users/nabel/Projects/nnh-ai-studio

rm lib/ai/tools/autonomous.ts
rm lib/ai/tools/predictions.ts
rm lib/ai/tools/competitors.ts
```

---

## تعديل `lib/ai/tools/index.ts`

**شيل هاي الـ 3 imports و spreads:**

```typescript
// ❌ شيل هاي الأسطر
import { autonomousTools } from "./autonomous";
import { predictionTools } from "./predictions";
import { competitorTools } from "./competitors";

// ❌ وشيل هاي من الـ agentTools object
  ...autonomousTools,
  ...predictionTools,
  ...competitorTools,
```

**الـ tools/index.ts لازم يبقى فيه بس:**

```typescript
  ...reviewTools,      // ✅ يبقى
  ...profileTools,     // ✅ يبقى
  ...analyticsTools,   // ✅ يبقى
  ...postTools,        // ✅ يبقى
  ...memoryTools,      // ✅ يبقى
  ...notificationTools, // ✅ يبقى
```

---

## النتيجة بعد التنظيف

**قبل:** 37 tool مسجلة، 5 بس إلها UI cards
**بعد:** 25 tool مسجلة، 5 إلها UI cards + بنضيف cards جديدة بـ STEP 2

| Tool Group        | عدد الأدوات | UI Card موجود؟                             | الحالة                    |
| ----------------- | ----------- | ------------------------------------------ | ------------------------- |
| reviewTools       | ~5          | ✅ reply_to_review                         | يبقى                      |
| profileTools      | ~3          | ✅ get_business_stats, get_location_health | يبقى                      |
| analyticsTools    | ~4          | ❌ generic card                            | يبقى → يحتاج UI بـ STEP 2 |
| postTools         | ~2          | ✅ create_post                             | يبقى                      |
| memoryTools       | ~3          | ❌ generic card                            | يبقى → يحتاج UI بـ STEP 2 |
| notificationTools | ~5          | ❌ generic card                            | يبقى → يحتاج UI بـ STEP 2 |

---

## التحقق

```bash
# تأكد ما في import مكسور
grep -rn "autonomousTools\|predictionTools\|competitorTools" --include="*.ts" --include="*.tsx" lib/ app/
# المتوقع: 0 نتائج

# تأكد الـ tools index يعمل
grep "\.\.\..*Tools" lib/ai/tools/index.ts
# المتوقع: 6 أسطر بس (review, profile, analytics, post, memory, notification)
```

- [ ] تم حذف 3 tool files
- [ ] تم تنظيف tools/index.ts
- [ ] `npm run build` ناجح
