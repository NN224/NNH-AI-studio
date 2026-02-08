# 02: توصيل PendingApprovalsBanner 📋

## المشكلة

الـ component comment يقول:

> "Displayed at the top of Reviews and Posts pages"

لكن حالياً **موجود بس على Overview page**.

---

## الحالة الحالية

| الصفحة    | موجود؟                       |
| --------- | ---------------------------- |
| Overview  | ✅ نعم (overview-header.tsx) |
| Reviews   | ❌ لا                        |
| Posts     | ❌ لا                        |
| Assistant | ❌ (بنضيفه بخطوة 01)         |

---

## التنفيذ

### Reviews Page

**ملف:** `app/(dashboard)/dashboard/locations/[id]/reviews/` (ابحث عن الـ main client component)

أضف فوق محتوى الصفحة:

```typescript
import { PendingApprovalsBanner } from "@/components/agent/pending-approvals-banner";

// جوا الـ return، قبل الـ reviews list
<PendingApprovalsBanner locationId={locationId} />
```

### Posts Page

**ملف:** `app/(dashboard)/dashboard/locations/[id]/posts/` (ابحث عن الـ main client component)

نفس الشي:

```typescript
import { PendingApprovalsBanner } from "@/components/agent/pending-approvals-banner";

<PendingApprovalsBanner locationId={locationId} />
```

---

## وقت التنفيذ المتوقع

**30 دقيقة - ساعة** (2 imports + 2 JSX lines)

---

## التحقق

```bash
# تأكد الـ banner مستعمل بـ 3-4 أماكن
grep -rn "PendingApprovalsBanner" --include="*.tsx" app/ components/ | grep -v "node_modules"
# المتوقع: 4+ نتائج (التعريف + overview + reviews + posts + assistant)
```

- [ ] البانر ظاهر على Reviews page
- [ ] البانر ظاهر على Posts page
- [ ] البانر ظاهر على Assistant page (من خطوة 01)
- [ ] الضغط على "Review" بالبانر يوديك للـ action
