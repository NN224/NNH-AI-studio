# 02: حذف Services الميتة

## المشكلة

3 service files بمجلد `lib/services/` بدون ولا import واحد من أي مكان بالمشروع.
456 سطر كود ميت.

---

## الملفات المطلوب حذفها

### 1. `lib/services/event-correlation-service.ts` (142 سطر)

- **وظيفته:** ربط الأحداث ببعض (مثلاً review سلبي + انخفاض rating)
- **عدد الـ imports:** 0
- **ليش ميت:** بُني كـ "future feature" وما اتوصل أبداً

### 2. `lib/services/prediction-service.ts` (160 سطر)

- **وظيفته:** توقعات AI (rating predictions, review volume)
- **عدد الـ imports:** 0
- **ليش ميت:** الـ prediction tools تستخدم database مباشرة، هاد الـ service ما حدا بيستخدمه

### 3. `lib/services/report-service.ts` (154 سطر)

- **وظيفته:** توليد تقارير PDF/email
- **عدد الـ imports:** 0
- **ليش ميت:** بُني بس ما اتوصل بأي UI أو cron job

---

## أمر الحذف

```bash
cd /Users/nabel/Projects/nnh-ai-studio

rm lib/services/event-correlation-service.ts
rm lib/services/prediction-service.ts
rm lib/services/report-service.ts
```

## التحقق

```bash
# تأكد ما في import مكسور
grep -rn "event-correlation-service\|prediction-service\|report-service" --include="*.ts" --include="*.tsx" app/ lib/ components/
# المتوقع: 0 نتائج
```

## ⚠️ ملاحظة

مجلد `lib/services/` فيه services ثانية **مستعملة** - لا تحذفه كامل!
بس احذف الـ 3 ملفات فوق.

- [ ] تم الحذف
- [ ] تم التحقق
