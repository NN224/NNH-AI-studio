# 04: إضافة Tool UI Cards للأدوات المتبقية 🎴

## المشكلة

بعد تنظيف STEP 1، عندك 6 مجموعات tools:

- 3 عندها custom UI cards ✅
- 3 بتظهر generic "✅ Completed" card ❌

---

## الحالة الحالية

### ✅ عندها Custom UI Cards (ما تحتاج شي)

| Tool                  | Card Component     | ملف                                                 |
| --------------------- | ------------------ | --------------------------------------------------- |
| `reply_to_review`     | ReplyApprovalCard  | `components/agent/tool-ui/reply-approval-card.tsx`  |
| `create_post`         | PostPreviewCard    | `components/agent/tool-ui/post-preview-card.tsx`    |
| `get_business_stats`  | BusinessStatsCard  | `components/agent/tool-ui/business-stats-card.tsx`  |
| `get_location_health` | LocationHealthCard | `components/agent/tool-ui/location-health-card.tsx` |
| `get_pending_actions` | ActionListCard     | `components/agent/tool-ui/action-list-card.tsx`     |

### ❌ بتظهر Generic Card (تحتاج UI)

#### 1. Analytics Tools (4 أدوات)

| Tool Name                 | شو يرجع                     | نوع Card المقترح                             |
| ------------------------- | --------------------------- | -------------------------------------------- |
| `get_activity_summary`    | ملخص النشاط اليومي/الأسبوعي | **ActivitySummaryCard** - أرقام + mini chart |
| `get_urgent_alerts`       | تنبيهات عاجلة               | **AlertsCard** - قائمة ملونة بالأولوية       |
| `get_review_trends`       | اتجاهات المراجعات           | **TrendsCard** - sparkline chart             |
| `get_performance_metrics` | مقاييس الأداء               | **MetricsCard** - KPI boxes                  |

#### 2. Notification Tools (5 أدوات)

| Tool Name                         | شو يرجع          | نوع Card المقترح                        |
| --------------------------------- | ---------------- | --------------------------------------- |
| `get_notifications`               | قائمة إشعارات    | **NotificationListCard** - grouped list |
| `mark_notification_read`          | تأكيد قراءة      | لا يحتاج card (رسالة نصية كافية)        |
| `mark_all_notifications_read`     | تأكيد قراءة الكل | لا يحتاج card                           |
| `get_notification_preferences`    | إعدادات          | لا يحتاج card                           |
| `update_notification_preferences` | تأكيد تحديث      | لا يحتاج card                           |

#### 3. Memory Tools (3 أدوات)

| Tool Name             | شو يرجع      | نوع Card المقترح                      |
| --------------------- | ------------ | ------------------------------------- |
| `remember_preference` | تأكيد حفظ    | لا يحتاج card (رسالة نصية كافية)      |
| `recall_context`      | ذاكرة + سياق | **MemoryRecallCard** - قائمة memories |
| `forget_preference`   | تأكيد حذف    | لا يحتاج card                         |

---

## الأولوية الحقيقية

### يحتاج Card فعلاً (نتائج معقدة):

1. **ActivitySummaryCard** - بيانات كثيرة، الـ AI text ما يكفي
2. **AlertsCard** - تنبيهات عاجلة لازم تكون واضحة بصرياً
3. **NotificationListCard** - قائمة طويلة أفضل بـ card

### ما يحتاج Card (رسالة نصية كافية):

- `mark_notification_read` → "✅ تم قراءة الإشعار"
- `remember_preference` → "✅ تم حفظ التفضيل"
- `forget_preference` → "✅ تم حذف التفضيل"
- `mark_all_notifications_read` → "✅ تم قراءة جميع الإشعارات"

---

## التنفيذ

### 1. أنشئ Card Components جديدة

```
components/agent/tool-ui/
├── reply-approval-card.tsx      # ✅ موجود
├── post-preview-card.tsx        # ✅ موجود
├── business-stats-card.tsx      # ✅ موجود
├── location-health-card.tsx     # ✅ موجود
├── action-list-card.tsx         # ✅ موجود
├── activity-summary-card.tsx    # 🆕 جديد
├── alerts-card.tsx              # 🆕 جديد
└── notification-list-card.tsx   # 🆕 جديد
```

### 2. أضفهم للـ ToolMessageRenderer

**ملف:** `components/agent/tool-message-renderer.tsx`

أضف cases جديدة:

```typescript
case "get_activity_summary":
  return <ActivitySummaryCard data={toolResult} />;
case "get_urgent_alerts":
  return <AlertsCard data={toolResult} />;
case "get_notifications":
  return <NotificationListCard data={toolResult} />;
```

### 3. نموذج Card بسيط (للإلهام)

```tsx
// components/agent/tool-ui/activity-summary-card.tsx
export function ActivitySummaryCard({ data }: { data: any }) {
  if (!data?.success) return <GenericErrorCard />;

  const { summary } = data;
  return (
    <div className="rounded-lg border p-4 space-y-3">
      <h4 className="font-medium">📊 Activity Summary</h4>
      <div className="grid grid-cols-3 gap-3 text-center">
        <div>
          <div className="text-2xl font-bold">{summary.newReviewsToday}</div>
          <div className="text-xs text-muted-foreground">Today</div>
        </div>
        <div>
          <div className="text-2xl font-bold">{summary.newReviewsThisWeek}</div>
          <div className="text-xs text-muted-foreground">This Week</div>
        </div>
        <div>
          <div className="text-2xl font-bold text-orange-500">
            {summary.pendingReplies}
          </div>
          <div className="text-xs text-muted-foreground">Pending</div>
        </div>
      </div>
    </div>
  );
}
```

---

## التحقق

- [ ] `get_activity_summary` يظهر ActivitySummaryCard
- [ ] `get_urgent_alerts` يظهر AlertsCard
- [ ] `get_notifications` يظهر NotificationListCard
- [ ] باقي الأدوات تظهر رسالة نصية واضحة (مش بس "✅ Completed")
- [ ] ما في tool يظهر generic card فاضي
