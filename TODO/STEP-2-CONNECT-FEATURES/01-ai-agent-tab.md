# 01: إضافة تاب AI Agent 🤖

## ليش هاد أهم شي؟

حالياً الـ chat مدفون جوا الـ Overview page. العميل لازم يعرف إنه عنده AI Assistant.
تاب مخصص = الـ AI صار first-class feature بالمنتج.

---

## المطلوب

### 1. إضافة التاب بالـ Navigation

**ملف:** `app/(dashboard)/dashboard/locations/[id]/_components/tabs-navigation.tsx`

أضف تاب جديد بعد "overview":

```typescript
{
  value: "assistant",
  label: t("assistant") || "AI Assistant",
  icon: BotIcon, // أو Sparkles من lucide-react
  href: `/dashboard/locations/${locationId}/assistant`,
}
```

**الترتيب المقترح:** overview → **assistant** → reviews → posts → profile → ...

### 2. إنشاء Route جديد

**أنشئ المجلد والملفات:**

```
app/(dashboard)/dashboard/locations/[id]/assistant/
├── page.tsx          # Server component
└── assistant-client.tsx  # Client component
```

**`page.tsx`:**

```typescript
import { AssistantClient } from "./assistant-client";

export default async function AssistantPage({
  params,
}: {
  params: { id: string };
}) {
  return <AssistantClient locationId={params.id} />;
}
```

**`assistant-client.tsx`:**
يستخدم نفس الـ components الموجودة:

```typescript
"use client";

import { ChatInterface } from "../_components/chat/chat-interface";
import { PendingApprovalsBanner } from "@/components/agent/pending-approvals-banner";

export function AssistantClient({ locationId }: { locationId: string }) {
  return (
    <div className="flex flex-col h-full">
      <PendingApprovalsBanner locationId={locationId} />
      <ChatInterface locationId={locationId} />
    </div>
  );
}
```

### 3. التعامل مع الـ Chat بالـ Overview

بعد إضافة التاب الجديد عندك خيارين:

**خيار A: شيل الـ Chat من Overview** (مُوصى)

- Overview يبقى dashboard cards بس (Daily Brief, Health Score, Quick Actions)
- الـ Chat يكون بس بتاب Assistant
- أوضح وأنظف للعميل

**خيار B: خلّي Chat مصغّر بالـ Overview**

- Overview يحتفظ بـ chat widget صغير
- تاب Assistant يكون full-screen chat
- أعقد بس أكثر accessibility

### 4. i18n

**أضف الترجمة:**

`messages/en.json`:

```json
{
  "assistant": "AI Assistant"
}
```

`messages/ar.json`:

```json
{
  "assistant": "مساعد AI"
}
```

---

## الـ Components الموجودة والجاهزة

كل هاي الأشياء **مبنية ومُختبرة** - بس لازم تتحط بالمكان الصح:

| Component              | المسار                                          | الحالة  |
| ---------------------- | ----------------------------------------------- | ------- |
| ChatInterface          | `_components/chat/chat-interface.tsx`           | ✅ جاهز |
| ChatMessages           | `_components/chat/chat-messages.tsx`            | ✅ جاهز |
| ChatInput              | `_components/chat/chat-input.tsx`               | ✅ جاهز |
| ToolMessageRenderer    | `components/agent/tool-message-renderer.tsx`    | ✅ جاهز |
| PendingApprovalsBanner | `components/agent/pending-approvals-banner.tsx` | ✅ جاهز |
| 5 Tool UI Cards        | `components/agent/tool-ui/*`                    | ✅ جاهز |

**ما تحتاج تبني شي جديد** - بس توصيل.

---

## التحقق

- [ ] تاب "AI Assistant" ظاهر بالـ navigation
- [ ] الضغط عليه يفتح `/dashboard/locations/{id}/assistant`
- [ ] الـ ChatInterface شغال وبيرسل/يستقبل رسائل
- [ ] PendingApprovalsBanner ظاهر فوق الـ chat
- [ ] Tool cards بتظهر لما الـ AI يستخدم أداة
