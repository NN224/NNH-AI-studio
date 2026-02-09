# ✅ MASTER CHECKLIST

## STEP 1: حذف الكود الميت 🗑️

**الوقت:** 1-2 ساعة | **الخطر:** صفر

### 01 - Dead API Routes (967 سطر)

- [ ] حذف `app/api/agent/pending-actions/route.ts`
- [ ] حذف `app/api/agent/stats/route.ts`
- [ ] حذف `app/api/autonomous/actions/route.ts`
- [ ] حذف `app/api/autonomous/guardrails/route.ts`
- [ ] حذف `app/api/autonomous/settings/route.ts`
- [ ] حذف `app/api/autonomous/trigger/route.ts`
- [ ] حذف `app/api/semantic-search/stats/route.ts`
- [ ] حذف المجلدات الفارغة

### 02 - Dead Services (456 سطر)

- [ ] حذف `lib/services/event-correlation-service.ts`
- [ ] حذف `lib/services/prediction-service.ts`
- [ ] حذف `lib/services/report-service.ts`

### 03 - Dead AI Modules (2,119 سطر)

- [ ] حذف `lib/ai/competitive/` بالكامل
- [ ] حذف `lib/ai/predictions/` بالكامل

### 04 - Dead Inngest + Autonomous (~4,400 سطر)

- [ ] حذف 11 ملف inngest غير مسجل
- [ ] حذف `lib/inngest/functions/autonomous-agent.ts`
- [ ] حذف `lib/ai/autonomous/` بالكامل
- [ ] تنظيف `app/api/inngest/route.ts`
- [ ] تنظيف `lib/inngest/functions/index.ts`
- [ ] تنظيف autonomous من Settings page
- [ ] تنظيف autonomous من locations action

### 05 - Dead AI Tools

- [ ] حذف `lib/ai/tools/autonomous.ts`
- [ ] حذف `lib/ai/tools/predictions.ts`
- [ ] حذف `lib/ai/tools/competitors.ts`
- [ ] تنظيف `lib/ai/tools/index.ts`

### 06 - Dead Actions (257 سطر)

- [ ] حذف `app/actions/dna-versions.ts`
- [ ] تنظيف import من `brand-dna.ts`

### ✓ STEP 1 Checkpoint

- [ ] `npm run build` ناجح
- [ ] 0 import errors

---

## STEP 2: توصيل الميزات 🔌

**الوقت:** 3-5 أيام | **الخطر:** متوسط

### 01 - AI Agent Tab (أهم شي)

- [ ] إضافة تاب "AI Assistant" بـ tabs-navigation.tsx
- [ ] إنشاء route `/dashboard/locations/{id}/assistant`
- [ ] إنشاء `page.tsx` + `assistant-client.tsx`
- [ ] ChatInterface شغال بالتاب الجديد
- [ ] i18n ترجمة مضافة

### 02 - PendingApprovalsBanner

- [ ] مضاف على Reviews page
- [ ] مضاف على Posts page
- [ ] مضاف على Assistant page

### 03 - Semantic Router UI

- [ ] قراءة X-Routed-Agent من response headers
- [ ] عرض agent badge فوق رد الـ AI
- [ ] Agent labels مترجمة ومفهومة

### 04 - Tool UI Cards

- [ ] ActivitySummaryCard مبني ومتوصل
- [ ] AlertsCard مبني ومتوصل
- [ ] NotificationListCard مبني ومتوصل
- [ ] ToolMessageRenderer محدّث بالـ cases الجديدة

### ✓ STEP 2 Checkpoint

- [ ] `npm run build` ناجح
- [ ] كل features مرئية ومتاحة

---

## STEP 3: التحقق النهائي ✅

**الوقت:** 2-3 ساعات

### 01 - Dead Code Scan

- [ ] 0 dead API routes
- [ ] 0 unused components
- [ ] 0 unused services
- [ ] 0 unregistered inngest functions

### 02 - Feature Visibility

- [ ] AI Assistant tab ظاهر ويشتغل
- [ ] كل tool بيظهر نتيجة واضحة (مش generic)
- [ ] PendingApprovalsBanner على 4 صفحات
- [ ] Semantic router badge ظاهر
- [ ] صفر ذكر لـ autonomous/predictions/competitors بالـ UI

### 03 - Build & Test

- [ ] `npm run build` ✅
- [ ] `npx tsc --noEmit` ✅
- [ ] Dev server يشتغل بدون errors
- [ ] Manual smoke test ناجح
- [ ] Git commit

---

## 📊 الملخص النهائي

| البند                           | قبل       | بعد                              |
| ------------------------------- | --------- | -------------------------------- |
| سطور كود ميت                    | ~6,500+   | 0                                |
| API routes ميتة                 | 7         | 0                                |
| Services ميتة                   | 3         | 0                                |
| Inngest functions ميتة          | 12        | 0                                |
| AI tools بدون backend           | 3 مجموعات | 0                                |
| Features مخفية                  | 5+        | 0                                |
| تاب AI Agent                    | ❌        | ✅                               |
| PendingApprovalsBanner coverage | 1 صفحة    | 4 صفحات                          |
| Semantic router visibility      | مخفي      | ✅ ظاهر                          |
| Tool UI cards                   | 5 من 37   | 8 من 25 (+ generic مناسب للباقي) |
