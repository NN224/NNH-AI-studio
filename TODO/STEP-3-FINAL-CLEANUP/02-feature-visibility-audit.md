# 02: فحص رؤية الميزات 👁️

## القاعدة: كل feature لازم يكون إلها مسار من الـ UI

### خريطة الميزات المطلوبة

افتح المشروع بالـ browser وتأكد يدوياً:

---

### Dashboard Tabs (لكل location)

| تاب              | Route                                  | شو المفروض يكون فيه                             | ✅/❌ |
| ---------------- | -------------------------------------- | ----------------------------------------------- | ----- |
| Overview         | `/dashboard/locations/{id}`            | Daily Brief, Health Score, Quick Actions        |       |
| **AI Assistant** | `/dashboard/locations/{id}/assistant`  | **ChatInterface كامل + PendingApprovalsBanner** |       |
| Reviews          | `/dashboard/locations/{id}/reviews`    | Reviews list + PendingApprovalsBanner           |       |
| Posts            | `/dashboard/locations/{id}/posts`      | Posts management + PendingApprovalsBanner       |       |
| Profile          | `/dashboard/locations/{id}/profile`    | Business profile editing                        |       |
| Attributes       | `/dashboard/locations/{id}/attributes` | Location attributes                             |       |
| Media            | `/dashboard/locations/{id}/media`      | Photos/videos management                        |       |
| Insights         | `/dashboard/locations/{id}/insights`   | Analytics dashboard                             |       |
| Settings         | `/dashboard/locations/{id}/settings`   | Location settings (**بدون autonomous toggle**)  |       |

---

### AI Chat Features

| ميزة                       | كيف تختبر                                            | ✅/❌ |
| -------------------------- | ---------------------------------------------------- | ----- |
| Chat الأساسي               | اكتب رسالة وشوف الرد                                 |       |
| Semantic Router badge      | شوف الـ agent name فوق الرد                          |       |
| Tool: reply_to_review      | اطلب "reply to my latest review" → ReplyApprovalCard |       |
| Tool: create_post          | اطلب "create a post about..." → PostPreviewCard      |       |
| Tool: get_business_stats   | اطلب "show my stats" → BusinessStatsCard             |       |
| Tool: get_location_health  | اطلب "how's my business doing?" → LocationHealthCard |       |
| Tool: get_pending_actions  | اطلب "any pending actions?" → ActionListCard         |       |
| Tool: get_activity_summary | اطلب "activity summary" → ActivitySummaryCard        |       |
| Tool: get_urgent_alerts    | اطلب "any urgent alerts?" → AlertsCard               |       |
| Tool: get_notifications    | اطلب "show notifications" → NotificationListCard     |       |
| Tool: memory tools         | اطلب "remember I prefer formal tone" → نص تأكيد      |       |

---

### PendingApprovalsBanner

| الصفحة       | ظاهر؟              | ✅/❌ |
| ------------ | ------------------ | ----- |
| Overview     | نعم (كان موجود)    |       |
| AI Assistant | نعم (من STEP 2-01) |       |
| Reviews      | نعم (من STEP 2-02) |       |
| Posts        | نعم (من STEP 2-02) |       |

---

### أشياء يجب أن تكون غير موجودة

| شي                              | المفروض               | ✅/❌ |
| ------------------------------- | --------------------- | ----- |
| Autonomous toggle بالـ Settings | **محذوف أو disabled** |       |
| أي ذكر لـ "autonomous" بالـ UI  | **صفر**               |       |
| أي ذكر لـ "predictions" بالـ UI | **صفر**               |       |
| أي ذكر لـ "competitors" بالـ UI | **صفر**               |       |

---

## القاعدة النهائية

> إذا العميل يقدر يشوفه ويستخدمه = ✅
> إذا العميل ما يعرف إنه موجود = ❌ يتحذف أو يتوصل
