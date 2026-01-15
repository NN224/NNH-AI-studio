# Overview Page Redesign Plan

## 🎯 الرؤية الجديدة

**من:** Dashboard تفاعلي (العميل يرى أرقام ويضيع)
**إلى:** مركز تحكم ذكي مع "مدير" يبادر ويعمل

---

## ⭐ لحظة الـ "واو" (The Wow Moment)

> "اللحظة التي يفتح فيها العميل التطبيق ليجد أن 'المدير الذكي' قد قام بالفعل بتحليل مراجعات الأمس، وتجهيز الردود المناسبة، وتصميم منشور اليوم، وينتظر فقط ضغطة زر 'موافق' للنشر."

---

## 🥊 لماذا لن يستخدم العميل ChatGPT بدلاً منا؟

| ChatGPT                  | نظامنا                                |
| ------------------------ | ------------------------------------- |
| يعطي نصاً ويقول "تفضل"   | ينفذ بضغطة زر واحدة                   |
| يبدأ "صفحة بيضاء" كل مرة | يحتفظ بـ Business DNA ويحدثها         |
| لا يبادر                 | يستيقظ ويقول "انتبه! 3 مراجعات سلبية" |

---

## 🏰 الخندق (The Moat) - لماذا لا يغادر بعد 3 أشهر؟

**تأثير تراكم البيانات:**

- كل تعديل على مسودة → يحدث الـ Embeddings
- بعد 3 أشهر → الـ AI "يفهم نظرات عينيه"
- المغادرة = العودة لـ AI "غبي" يحتاج تدريب من الصفر

---

## 🔑 المبادئ الأساسية

### 1. Daily Brief أولاً (ليس Chat فارغ)

أول شي يراه العميل:

```
☀️ صباح الخير يا أحمد!

أثناء نومك:
├── 📥 وصلتك 4 مراجعات جديدة
│   ├── ⭐⭐⭐⭐⭐ من سارة → جهزت رد شكر
│   ├── ⭐⭐⭐⭐⭐ من خالد → جهزت رد شكر
│   ├── ⭐⭐⭐ من محمد → جهزت رد اعتذار (يشتكي من الانتظار)
│   └── ⭐⭐ من فاطمة → ⚠️ يحتاج انتباهك
│
├── 📝 جهزت لك بوست اليوم
│   └── [صورة قهوة + نص عن العرض الصباحي]
│
└── [✅ اعتمد الكل] [👁️ راجع التفاصيل]
```

### 2. Batch Approval (ضغطة واحدة)

- الردود عالية الثقة (>85%) → اعتماد جماعي
- الردود المنخفضة → تحتاج نظرة
- لا عرض كل مراجعة منفصلة

### 3. AI Learning مرئي للعميل

```
🧠 أفهمك بنسبة 73%
   تعلمت من 23 تعديل قمت به

   [نبرة ودودة] [تحب تذكر اسم العميل] [تتجنب الاعتذار المبالغ]
```

### 4. Proactive Notifications

- Push للمراجعات السلبية (1-2 نجوم)
- Email Digest يومي
- WhatsApp للعاجل (اختياري)

### 5. Day 0 Experience (المستخدم الجديد) 🆕

**المشكلة:** الـ Daily Brief يعتمد على "ما حدث أثناء نومك" - لكن المستخدم الجديد ليس لديه "أمس"

**الحل:** `generateWelcomeBrief` function

```
☀️ أهلاً بك يا أحمد!

حللت آخر 50 مراجعة سابقة لديك:
├── 📊 التقييم العام: ⭐ 4.2
├── 💚 ما يحبه العملاء: القهوة، الجو، الخدمة
├── ⚠️ ما يشتكون منه: المواقف، الانتظار
│
├── 📝 جهزت لك خطة تحسين
│   └── [عرض الخطة]
│
└── [✅ ابدأ الآن]
```

→ هذا يملأ الفراغ فوراً ويخلق "واو" من أول لحظة

### 6. Database Indexes (للأداء السريع) 🆕

**المشكلة:** الاستعلام "الردود المعلقة لهذا اللوكيشن" يجب أن يكون سريع جداً

**الحل:** إضافة index مركب في Drizzle schema

```typescript
// lib/db/schema.ts

export const reviewDrafts = pgTable(
  "review_drafts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reviewId: uuid("review_id").references(() => reviews.id),
    locationId: uuid("location_id").references(() => locations.id),
    draftReply: text("draft_reply"),
    confidence: decimal("confidence"),
    status: text("status")
      .$type<"pending" | "approved" | "rejected" | "edited">()
      .default("pending"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (t) => ({
    // Index للاستعلامات السريعة: "أعطني كل الردود المعلقة لهذا اللوكيشن"
    pendingByLocationIdx: index("pending_review_drafts_idx").on(
      t.locationId,
      t.status,
    ),
  }),
);

export const suggestedPosts = pgTable(
  "suggested_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    locationId: uuid("location_id").references(() => locations.id),
    content: text("content"),
    imageUrl: text("image_url"),
    status: text("status")
      .$type<"pending" | "approved" | "rejected">()
      .default("pending"),
    scheduledFor: date("scheduled_for"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (t) => ({
    // Index للاستعلامات السريعة: "أعطني كل البوستات المعلقة لهذا اللوكيشن"
    pendingByLocationIdx: index("pending_suggested_posts_idx").on(
      t.locationId,
      t.status,
    ),
  }),
);
```

→ هذا يضمن أن الـ Daily Brief يحمّل في < 100ms

### 7. Preview Trick (قبل الدفع) 🆕

**المشكلة:** عندما يضغط المستخدم "تنفيذ" (المقفل)، نرسله مباشرة لصفحة الدفع = conversion ضعيف

**الحل:** أظهر له Preview أولاً قبل صفحة الدفع

```
المستخدم يضغط [تنفيذ 🔒]
         ↓
┌─────────────────────────────────────┐
│   معاينة التغيير على Google Maps    │
│                                      │
│   ┌───────────────────────────────┐ │
│   │  [صورة البروفايل كما سيظهر]   │ │
│   │                               │ │
│   │  اسم المحل: مقهى الصباح       │ │
│   │  الوصف: (النص الجديد هنا)     │ │
│   │  ← هذا ما سيراه عملاؤك       │ │
│   └───────────────────────────────┘ │
│                                      │
│   [تأكيد التحديث 🔒] ← هنا يدفع    │
│                                      │
└─────────────────────────────────────┘
```

**لماذا هذا أفضل:**

```
AIDA Model:
A - Attention: الـ AI اقترح تحسين ✅
I - Interest: المستخدم قرأ الاقتراح ✅
D - Desire: المستخدم يرى كيف سيبدو! ← هذه الخطوة المفقودة
A - Action: يدفع ويشتري
```

**الـ Preview يحقق Desire قبل طلب المال**

```typescript
// components/agent/tool-ui/preview-modal.tsx

interface PreviewModalProps {
  type: 'profile' | 'post' | 'reply';
  before: React.ReactNode;
  after: React.ReactNode;
  onConfirm: () => void; // يفتح صفحة الدفع
}

export function PreviewModal({ type, before, after, onConfirm }: PreviewModalProps) {
  return (
    <Dialog>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>معاينة التغيير</DialogTitle>
          <DialogDescription>
            هذا ما سيراه عملاؤك بعد التحديث
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-muted-foreground mb-2">الآن</p>
            <div className="border rounded-lg p-4 opacity-60">
              {before}
            </div>
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-2">بعد التحديث</p>
            <div className="border rounded-lg p-4 border-green-500 bg-green-500/5">
              {after}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            onClick={onConfirm}
            className="w-full bg-gradient-to-r from-yellow-600 to-orange-600"
          >
            <Lock className="w-4 h-4 mr-2" />
            تأكيد التحديث - اشترك الآن
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

→ هذا يزيد الـ conversion لأن المستخدم "يشعر" بالقيمة قبل الدفع

---

## 💎 استراتيجية الـ Freemium

### المبدأ: "المدير الذكي موجود، لكنه مكبل اليدين"

```
يحلل؟ ✅ نعم
يقترح؟ ✅ نعم
يكتب؟ ✅ نعم
ينفذ؟ ⛔ هنا يدفع المال
```

### جدول الصلاحيات

| النوع          | المحتوى        | زر النسخ | زر التنفيذ |
| -------------- | -------------- | -------- | ---------- |
| **بوستات**     | مشوش/جزئي      | ❌       | 🔒         |
| **ردود**       | كامل           | ✅       | 🔒         |
| **صور**        | blur/watermark | ❌       | 🔒         |
| **SEO**        | جزئي           | -        | 🔒         |
| **Categories** | كامل           | -        | 🔒         |

**المنطق:**

- البوستات = عمل إبداعي → احمِه
- المراجعات = عمل روتيني → العميل يدفع للأتمتة

---

## 📐 الهيكل الجديد للصفحة

```
┌─────────────────────────────────────────────────────────┐
│                     Daily Brief                          │
│  "صباح الخير! جهزت لك 4 ردود وبوست جديد"                │
│  [✅ اعتمد الكل]                                         │
├─────────────────────────────────────┬───────────────────┤
│                                     │                   │
│         Pending Actions             │   AI Learning     │
│    (ما يحتاج انتباهك)               │   "أفهمك 73%"     │
│                                     │                   │
│  ─────────────────────────          │   Quick Stats     │
│                                     │   ⭐ 4.6 | 127📝   │
│         Chat Area                   │                   │
│    (للطلبات الخاصة)                 │   Notification    │
│                                     │   Settings        │
│                                     │                   │
└─────────────────────────────────────┴───────────────────┘
```

---

## المراحل

### Phase 1: Daily Brief + Batch Approval

**ملفات جديدة:**

```typescript
// components/dashboard/daily-brief.tsx

interface DailyBriefProps {
  userName: string;
  pendingReviews: ReviewWithDraft[];
  suggestedPost: GeneratedPost | null;
  overnightStats: {
    newReviews: number;
    avgRating: number;
    profileViews: number;
  };
}

export function DailyBrief({
  userName,
  pendingReviews,
  suggestedPost,
  overnightStats,
}: DailyBriefProps) {
  return (
    <div className="space-y-6 p-6">
      {/* الترحيب */}
      <header>
        <h1 className="text-2xl font-bold">صباح الخير يا {userName} ☀️</h1>
        <p className="text-muted-foreground">
          أثناء غيابك، جهزت لك {pendingReviews.length} رد
          {suggestedPost && " وبوست جديد"}
        </p>
      </header>

      {/* الردود الجاهزة */}
      <BatchApprovalCard reviews={pendingReviews} />

      {/* بوست اليوم */}
      {suggestedPost && <TodayPostCard post={suggestedPost} />}

      {/* زر الاعتماد الشامل */}
      <Button size="lg" className="w-full">
        ✅ اعتمد الكل وابدأ يومك
      </Button>
    </div>
  );
}
```

```typescript
// components/dashboard/batch-approval-card.tsx

interface BatchApprovalCardProps {
  reviews: Array<{
    review: Review;
    draftReply: string;
    confidence: number;
  }>;
}

export function BatchApprovalCard({ reviews }: BatchApprovalCardProps) {
  const highConfidence = reviews.filter((r) => r.confidence > 0.85);
  const needsReview = reviews.filter((r) => r.confidence <= 0.85);

  return (
    <Card>
      <CardHeader>
        <CardTitle>📬 {reviews.length} ردود جاهزة</CardTitle>
      </CardHeader>
      <CardContent>
        {/* الردود عالية الثقة - اعتماد جماعي */}
        {highConfidence.length > 0 && (
          <div className="mb-4">
            <p className="text-sm text-muted-foreground mb-2">
              {highConfidence.length} ردود جاهزة للنشر مباشرة
            </p>
            <Button onClick={() => approveAll(highConfidence)}>
              ✅ اعتمد {highConfidence.length} ردود
            </Button>
          </div>
        )}

        {/* الردود التي تحتاج مراجعة */}
        {needsReview.length > 0 && (
          <div className="border-t pt-4">
            <p className="text-sm text-amber-600 mb-2">
              ⚠️ {needsReview.length} ردود تحتاج نظرتك
            </p>
            {needsReview.map((r) => (
              <ReviewDraftCard key={r.review.id} {...r} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

---

### Phase 2: AI Learning Indicator

**ملف جديد:**

```typescript
// components/dashboard/ai-learning-indicator.tsx

interface AILearningIndicatorProps {
  totalEdits: number;
  learnedPreferences: string[];
  accuracyScore: number; // 0-100
}

export function AILearningIndicator({
  totalEdits,
  learnedPreferences,
  accuracyScore,
}: AILearningIndicatorProps) {
  return (
    <Card className="bg-gradient-to-br from-violet-500/10 to-purple-500/10">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Brain className="w-8 h-8 text-violet-500" />
          <div>
            <p className="font-medium">أفهمك بنسبة {accuracyScore}%</p>
            <p className="text-xs text-muted-foreground">
              تعلمت من {totalEdits} تعديل قمت به
            </p>
          </div>
        </div>

        {/* ما تعلمه */}
        <div className="mt-3 flex flex-wrap gap-1">
          {learnedPreferences.slice(0, 5).map((pref) => (
            <Badge key={pref} variant="secondary" className="text-xs">
              {pref}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
```

**متطلبات Backend:**

- جدول `user_preferences` لتخزين التفضيلات المتعلمة
- حساب `accuracyScore` بناءً على نسبة القبول بدون تعديل
- استخراج `learnedPreferences` من الـ Embeddings

---

### Phase 3: Notification Preferences

**ملف جديد:**

```typescript
// lib/notifications/notification-service.ts

type NotificationChannel = "push" | "email" | "whatsapp" | "in-app";

interface NotificationPreferences {
  urgentReviews: NotificationChannel[]; // 1-2 نجوم
  newReviews: NotificationChannel[]; // 3-5 نجوم
  dailyDigest: boolean;
  digestTime: string; // "08:00"
}
```

**Inngest Job للإشعارات:**

```typescript
// lib/inngest/functions/urgent-review-alert.ts

export const sendUrgentReviewAlert = inngest.createFunction(
  { id: "urgent-review-alert" },
  { event: "review/negative.received" },
  async ({ event, step }) => {
    const { review, location, user } = event.data;

    // إذا المراجعة 1-2 نجوم → إشعار فوري
    if (review.rating <= 2) {
      await step.run("send-alert", async () => {
        await sendPushNotification(user.id, {
          title: "⚠️ مراجعة سلبية جديدة",
          body: `${review.authorName} أعطاك ${review.rating} نجوم. جهزت رد سريع.`,
          action: `/dashboard/locations/${location.id}/reviews/${review.id}`,
        });
      });
    }
  },
);
```

**UI Component:**

```typescript
// components/dashboard/notification-settings.tsx

export function NotificationSettings() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="w-4 h-4" />
          إعدادات التنبيهات
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <Label>المراجعات السلبية (1-2 نجوم)</Label>
          <Switch defaultChecked />
        </div>
        <div className="flex items-center justify-between">
          <Label>ملخص يومي</Label>
          <Switch defaultChecked />
        </div>
        <div className="flex items-center justify-between">
          <Label>وقت الملخص</Label>
          <Select defaultValue="08:00">
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="08:00">8:00 ص</SelectItem>
              <SelectItem value="09:00">9:00 ص</SelectItem>
              <SelectItem value="10:00">10:00 ص</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}
```

---

### Phase 4: Chat Improvements

كما كان في الخطة السابقة:

1. **Chat Header** - عنوان + Status indicator
2. **Empty State** - رسالة ترحيبية تفاعلية
3. **Loading States** - "جاري التفكير..."
4. **Action Buttons** - [Approve & Send] [Edit] [Skip]

---

### Phase 5: Proactive Alerts (Inngest)

**الـ Jobs المطلوبة:**

```typescript
// lib/inngest/functions/proactive-alerts.ts

// 1. توليد ردود المراجعات الجديدة تلقائياً
export const generateReviewReplies = inngest.createFunction(
  { id: "generate-review-replies" },
  { event: "review/new.received" },
  async ({ event, step }) => {
    // توليد رد مقترح باستخدام AI
    // حفظه في review_drafts
    // إرسال إشعار للعميل
  },
);

// 2. توليد بوست يومي
export const generateDailyPost = inngest.createFunction(
  { id: "generate-daily-post" },
  { cron: "0 6 * * *" }, // 6 صباحاً
  async ({ step }) => {
    // لكل location نشطة
    // توليد بوست مقترح
    // حفظه في suggested_posts
  },
);

// 3. إرسال Daily Digest
export const sendDailyDigest = inngest.createFunction(
  { id: "send-daily-digest" },
  { cron: "0 8 * * *" }, // 8 صباحاً
  async ({ step }) => {
    // لكل user
    // تجميع ما حدث أثناء الليل
    // إرسال email/push
  },
);
```

---

## ToolGuard Component (للـ Freemium)

```typescript
// components/agent/tool-ui/tool-guard.tsx

interface ToolGuardProps {
  isPro: boolean;
  preview: React.ReactNode;
  action: React.ReactNode;
  blurData?: boolean;
}

export function ToolGuard({
  isPro,
  preview,
  action,
  blurData = false,
}: ToolGuardProps) {
  if (isPro) {
    return (
      <div className="border rounded-lg p-4 bg-card">
        {preview}
        <div className="mt-4">{action}</div>
      </div>
    );
  }

  return (
    <div className="border border-yellow-500/20 rounded-lg p-4 bg-gradient-to-b from-card to-yellow-500/5">
      <div className={blurData ? "blur-sm select-none" : ""}>{preview}</div>

      <div className="mt-4 flex flex-col items-center gap-3 border-t pt-4">
        <p className="text-sm text-muted-foreground text-center">
          أنا جاهز لتنفيذ هذا التغيير فوراً على حسابك في Google.
        </p>
        <Button className="w-full bg-gradient-to-r from-yellow-600 to-orange-600">
          <Lock className="w-4 h-4 mr-2" />
          ترقية للاعتماد والمزامنة
        </Button>
      </div>
    </div>
  );
}
```

---

## الملفات المتأثرة

### إنشاء جديد:

| الملف                                            | الوصف                      |
| ------------------------------------------------ | -------------------------- |
| `components/dashboard/daily-brief.tsx`           | الترحيب الصباحي            |
| `components/dashboard/batch-approval-card.tsx`   | اعتماد جماعي               |
| `components/dashboard/ai-learning-indicator.tsx` | مؤشر تعلم الـ AI           |
| `components/dashboard/notification-settings.tsx` | إعدادات التنبيهات          |
| `components/agent/tool-ui/tool-guard.tsx`        | حماية الأدوات للـ Freemium |
| `components/agent/tool-ui/preview-modal.tsx`     | معاينة التغيير قبل الدفع   |
| `lib/inngest/functions/proactive-alerts.ts`      | الإشعارات الاستباقية       |
| `lib/notifications/notification-service.ts`      | خدمة الإشعارات             |

### تعديل:

| الملف                 | التعديل           |
| --------------------- | ----------------- |
| `overview-client.tsx` | إعادة هيكلة كاملة |
| `lib/db/schema.ts`    | إضافة جداول جديدة |

### جداول Database جديدة (Drizzle Schema):

```typescript
// lib/db/schema.ts

import {
  pgTable,
  uuid,
  text,
  decimal,
  timestamp,
  date,
  boolean,
  time,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

// مسودات الردود المولدة
export const reviewDrafts = pgTable(
  "review_drafts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reviewId: uuid("review_id").references(() => reviews.id, {
      onDelete: "cascade",
    }),
    locationId: uuid("location_id").references(() => locations.id, {
      onDelete: "cascade",
    }),
    draftReply: text("draft_reply"),
    confidence: decimal("confidence", { precision: 3, scale: 2 }),
    status: text("status")
      .$type<"pending" | "approved" | "rejected" | "edited">()
      .default("pending"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (t) => ({
    // Index للاستعلام السريع: "الردود المعلقة لهذا اللوكيشن"
    pendingByLocationIdx: index("pending_review_drafts_idx").on(
      t.locationId,
      t.status,
    ),
  }),
);

// البوستات المقترحة
export const suggestedPosts = pgTable(
  "suggested_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    locationId: uuid("location_id").references(() => locations.id, {
      onDelete: "cascade",
    }),
    content: text("content"),
    imageUrl: text("image_url"),
    status: text("status")
      .$type<"pending" | "approved" | "rejected">()
      .default("pending"),
    scheduledFor: date("scheduled_for"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (t) => ({
    // Index للاستعلام السريع: "البوستات المعلقة لهذا اللوكيشن"
    pendingByLocationIdx: index("pending_suggested_posts_idx").on(
      t.locationId,
      t.status,
    ),
  }),
);

// تفضيلات المستخدم المتعلمة
export const userPreferences = pgTable(
  "user_preferences",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => profiles.id, {
      onDelete: "cascade",
    }),
    preferenceKey: text("preference_key").notNull(),
    preferenceValue: text("preference_value"),
    confidence: decimal("confidence", { precision: 3, scale: 2 }),
    learnedFromEdits: integer("learned_from_edits").default(0),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (t) => ({
    // Index للاستعلام السريع: "تفضيلات هذا المستخدم"
    userPrefsIdx: index("user_preferences_idx").on(t.userId),
  }),
);

// إعدادات الإشعارات
export const notificationSettings = pgTable("notification_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .references(() => profiles.id, { onDelete: "cascade" })
    .unique(),
  urgentReviews: jsonb("urgent_reviews")
    .$type<string[]>()
    .default(["push", "email"]),
  newReviews: jsonb("new_reviews").$type<string[]>().default(["in-app"]),
  dailyDigest: boolean("daily_digest").default(true),
  digestTime: time("digest_time").default("08:00"),
  updatedAt: timestamp("updated_at").defaultNow(),
});
```

**ملاحظة مهمة:** الـ Indexes على `(locationId, status)` تضمن أن استعلامات الـ Daily Brief سريعة جداً (< 100ms)

---

## ترتيب التنفيذ

| المرحلة | المحتوى                         | الوقت |
| ------- | ------------------------------- | ----- |
| **1**   | Daily Brief + Batch Approval    | 2.5h  |
| **2**   | AI Learning Indicator           | 1.5h  |
| **3**   | Notification Settings + Inngest | 2h    |
| **4**   | Chat Improvements               | 1.5h  |
| **5**   | Proactive Alerts Backend        | 2h    |
| **6**   | ToolGuard + Freemium Logic      | 1h    |
| **7**   | Testing + Polish                | 1.5h  |

**المجموع: ~12 ساعة**

---

## Checklist قبل الـ Production

- [ ] Daily Brief يعمل بشكل ممتاز
- [ ] Batch Approval يعتمد الردود عالية الثقة
- [ ] AI Learning يظهر التقدم للعميل
- [ ] Notifications تصل في الوقت المناسب
- [ ] ToolGuard يحمي الأدوات للـ Freemium
- [ ] PreviewModal يعرض التغييرات قبل الدفع
- [ ] Inngest Jobs تعمل بشكل صحيح
- [ ] Database Indexes تعمل (< 100ms للـ Daily Brief)
- [ ] Day 0 Experience للمستخدمين الجدد
- [ ] Mobile responsive
- [ ] اختبار مع location جديدة (بدون بيانات)
- [ ] اختبار مع location قديمة (ببيانات كثيرة)

---

## للبدء

```bash
# تأكد إنك على الـ branch الصحيح
git checkout feature/overview-redesign

# افتح التصميم للمرجع
open design-mock-v2.html

# ابدأ من Phase 1: Daily Brief
```
