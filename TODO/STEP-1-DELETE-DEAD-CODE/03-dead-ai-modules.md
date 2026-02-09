# 03: حذف مجلدات AI الميتة

## المشكلة

مجلدين كاملين تحت `lib/ai/` بدون ولا import خارجي.
2,119 سطر كود ميت.

---

## المجلدات المطلوب حذفها

### 1. `lib/ai/competitive/` (1,315 سطر)

```
lib/ai/competitive/
├── google-places.ts   (252 سطر) - Google Places API integration
└── index.ts          (1,063 سطر) - Competitive analysis engine
```

- **وظيفته:** تحليل المنافسين، مقارنة ratings، insights
- **عدد الـ imports الخارجية:** 0
- **لا تخلط مع:** `lib/ai/tools/competitors.ts` (هاد tool ثاني - بيتحذف بـ 05-dead-ai-tools.md)

### 2. `lib/ai/predictions/` (804 سطر)

```
lib/ai/predictions/
└── index.ts   (804 سطر) - Prediction engine
```

- **وظيفته:** توقعات ratings, review volume, seasonal trends
- **عدد الـ imports الخارجية:** 0
- **لا تخلط مع:** `lib/ai/tools/predictions.ts` (هاد tool ثاني - بيتحذف بـ 05-dead-ai-tools.md)

---

## أمر الحذف

```bash
cd /Users/nabel/Projects/nnh-ai-studio

rm -rf lib/ai/competitive/
rm -rf lib/ai/predictions/
```

## التحقق

```bash
grep -rn "from.*ai/competitive\|from.*ai/predictions" --include="*.ts" --include="*.tsx" app/ lib/ components/
# المتوقع: 0 نتائج (الـ tools files بتتحذف بخطوة 05)
```

## ⚠️ مجلدات AI المستعملة (لا تلمسها)

هاي المجلدات تحت `lib/ai/` **مستعملة ومتوصلة**:

- ✅ `lib/ai/memory/` - مستعمل من ai-learning.ts, memory-processor.ts
- ✅ `lib/ai/review-analysis/` - مستعمل من review-analyzer
- ✅ `lib/ai/autonomous/` - بيتحذف لكن بخطوة ثانية (04-dead-inngest)
- ✅ `lib/ai/tools/` - الأدوات الرئيسية (بعضها يتحذف بـ 05)

- [ ] تم الحذف
- [ ] تم التحقق
