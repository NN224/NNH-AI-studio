# Overview Page Redesign Plan

## 🎯 الهدف

تحويل صفحة Overview من صفحة عرض بيانات إلى **مركز تحكم ذكي** يركز على الأولويات والإجراءات.

## 📐 التصميم المرجعي

`/design-mock-v2.html` - افتح الملف بالمتصفح لرؤية التصميم

---

## المراحل

### Phase 1: إعادة هيكلة Layout الرئيسي

**الملف:** `app/(dashboard)/dashboard/locations/[id]/overview-client.tsx`

#### التغييرات:

1. **Chat Area** → يصبح العنصر الرئيسي (flex-1)
2. **Priority Banner** → شريط علوي مضغوط فوق الـ Chat
3. **Sidebar** → تصغير من 320px إلى 256px

#### الهيكل الجديد:

```
┌─────────────────────────────────────────────────────────┐
│                    Priority Banner                       │
│  [🔴 5 Reviews] [📝 2 Posts] [❓ 3 Q&A]                  │
├─────────────────────────────────────┬───────────────────┤
│                                     │                   │
│                                     │   AI Insights     │
│           Chat Area                 │   ─────────────   │
│         (Main Focus)                │   Recent Activity │
│                                     │   ─────────────   │
│                                     │   Quick Stats     │
│                                     │                   │
└─────────────────────────────────────┴───────────────────┘
```

---

### Phase 2: Priority Banner Component

**ملف جديد:** `components/dashboard/priority-banner.tsx`

#### المميزات:

- عرض عدد المهام المعلقة حسب النوع
- ألوان تدل على الأولوية (أحمر = عاجل)
- نقر على البطاقة = يفتح الـ tab المناسب
- Animation للتحديثات الجديدة

#### Props:

```typescript
interface PriorityBannerProps {
  pendingReviews: number;
  pendingPosts: number;
  pendingQA: number;
  onItemClick: (type: "reviews" | "posts" | "qa") => void;
}
```

---

### Phase 3: Sidebar الجديد

#### الأقسام (من فوق لتحت):

1. **AI Insights** (جديد)
   - اقتراحات ذكية من الـ AI
   - مثال: "3 reviews need response within 24h"
   - زر Quick Action لكل insight

2. **Recent Activity** (بديل عن Chat History)
   - آخر 5 أحداث/تغييرات
   - مثال: "New 5-star review - 2h ago"
   - Timeline style مضغوط

3. **Quick Stats** (مضغوط)
   - Rating + Reviews count + Profile completion
   - في سطر واحد أو سطرين

#### ملفات جديدة:

- `components/dashboard/ai-insights-sidebar.tsx`
- `components/dashboard/recent-activity.tsx`

---

### Phase 4: تحسين Chat UI

#### التغييرات:

1. **Chat Header**
   - عنوان + Status indicator (Online/Thinking)
   - زر Clear Chat

2. **Message Cards المحسنة**
   - رسائل AI مع أزرار Action
   - مثال: عرض Review مع أزرار [Approve & Send] [Edit] [Skip]

3. **Input Area**
   - Textarea أكبر
   - زر إرسال واضح
   - Quick Actions (اختصارات)

---

### Phase 5: الحذف والتنظيف

#### يُحذف:

- `ChatHistorySection` component
- `CONVERSATIONS` section من Sidebar
- الأقسام الزائدة

#### يُنقل:

- بعض الـ logic من overview-client.tsx لـ components منفصلة

---

## الملفات المتأثرة

### تعديل:

- `app/(dashboard)/dashboard/locations/[id]/overview-client.tsx` (الملف الرئيسي)
- `components/dashboard/sidebar/` (إعادة هيكلة)

### إنشاء جديد:

- `components/dashboard/priority-banner.tsx`
- `components/dashboard/ai-insights-sidebar.tsx`
- `components/dashboard/recent-activity.tsx`
- `components/dashboard/chat/chat-header.tsx`
- `components/dashboard/chat/action-message.tsx`

### حذف:

- `components/dashboard/sidebar/chat-history-section.tsx` (إذا موجود)

---

## ترتيب التنفيذ

```
1. Layout restructure (1.5h)
   └── تغيير هيكل الصفحة الأساسي

2. Priority Banner (1h)
   └── Component جديد + ربطه

3. Sidebar redesign (2h)
   └── AI Insights + Recent Activity + Stats

4. Chat improvements (1.5h)
   └── Header + Action buttons + Better UI

5. Cleanup & polish (1h)
   └── حذف القديم + تنظيف + اختبار
```

**المجموع: ~7 ساعات**

---

## ملاحظات للتنفيذ

1. **لا تحذف أي functionality** - فقط نقل وإعادة ترتيب
2. **الـ Chat functionality** يبقى كما هو - فقط UI changes
3. **اختبر كل phase** قبل الانتقال للتالي
4. **Mobile responsive** - لا تنسى التجاوب

---

## للبدء

```bash
# تأكد إنك على الـ branch الصحيح
git checkout feature/overview-redesign

# افتح التصميم للمرجع
open design-mock-v2.html

# ابدأ من Phase 1
```
