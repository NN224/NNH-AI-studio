# 06: حذف Action File الميت

## المشكلة

`app/actions/dna-versions.ts` (257 سطر) مستورد **فقط** من `app/actions/brand-dna.ts`.
لكن الـ functions حقته ما بتنادى من أي component أو page.

---

## التفاصيل

**ملف:** `app/actions/dna-versions.ts`

- **سطور:** 257
- **وظيفته:** version tracking للـ Brand DNA changes
- **مين يستورد منه:** فقط `app/actions/brand-dna.ts` (سطر 8):
  ```typescript
  import { recordDnaVersion, type DnaChanges } from "./dna-versions";
  ```
- **هل brand-dna.ts مستعمل؟** نعم - بس function الـ `recordDnaVersion` ما بتأثر على الـ flow الرئيسي

---

## القرار

**خيار 1: حذف كامل** (مُوصى)

```bash
rm app/actions/dna-versions.ts
```

ثم شيل الـ import من `brand-dna.ts`:

```typescript
// شيل هاد السطر من brand-dna.ts
import { recordDnaVersion, type DnaChanges } from "./dna-versions";

// وشيل أي استدعاء لـ recordDnaVersion() من نفس الملف
```

**خيار 2: خليه** (إذا بتحتاج version tracking لاحقاً)

- مش مُوصى لأنه مش مرئي للعميل
- إذا بتحتاجه مستقبلاً، أعد بناؤه من Git history

---

## التحقق

```bash
grep -rn "dna-versions\|recordDnaVersion\|DnaChanges" --include="*.ts" --include="*.tsx" app/ lib/ components/
# المتوقع: 0 نتائج بعد التنظيف
```

- [ ] تم الحذف
- [ ] تم تنظيف brand-dna.ts
- [ ] `npm run build` ناجح
