# 04: حذف Inngest Functions الميتة + Autonomous System

## المشكلة

من أصل 27 ملف inngest function:

- **11 ملف مش مسجل** بالـ route (غير مفعّل أصلاً)
- **5 functions autonomous** مسجلة بس **بدون UI** للعميل
- مجلد `lib/ai/autonomous/` كامل (1,536 سطر) بدون واجهة

**المجموع: ~4,400 سطر**

---

## الجزء 1: حذف Inngest Functions الغير مسجلة

هاي الملفات موجودة بـ `lib/inngest/functions/` بس **مش مسجلة** بـ `app/api/inngest/route.ts`:

| ملف                        | سطور | وظيفته                          |
| -------------------------- | ---- | ------------------------------- |
| `competitive.ts`           | 281  | Competitor sync + insights      |
| `detect-events.ts`         | 55   | Event detection                 |
| `embedding-processor.ts`   | 433  | Embedding generation            |
| `generate-reports.ts`      | 75   | Report generation               |
| `monitor-system-health.ts` | 192  | System health monitoring        |
| `notifications.ts`         | 245  | Notification processing         |
| `overview-automation.ts`   | 754  | Review drafts, post suggestions |
| `predictions.ts`           | 78   | Prediction generation           |
| `send-critical-alert.ts`   | 33   | Critical alert emails           |
| `send-daily-summary.ts`    | 111  | Daily summary emails            |
| `cleanup-old-logs.ts`      | 67   | Log cleanup cron                |

```bash
cd /Users/nabel/Projects/nnh-ai-studio

rm lib/inngest/functions/competitive.ts
rm lib/inngest/functions/detect-events.ts
rm lib/inngest/functions/embedding-processor.ts
rm lib/inngest/functions/generate-reports.ts
rm lib/inngest/functions/monitor-system-health.ts
rm lib/inngest/functions/notifications.ts
rm lib/inngest/functions/overview-automation.ts
rm lib/inngest/functions/predictions.ts
rm lib/inngest/functions/send-critical-alert.ts
rm lib/inngest/functions/send-daily-summary.ts
rm lib/inngest/functions/cleanup-old-logs.ts
```

---

## الجزء 2: حذف Autonomous System بالكامل

### 2a: حذف ملف الـ inngest function

```bash
rm lib/inngest/functions/autonomous-agent.ts  # 545 سطر
```

### 2b: حذف مجلد الـ autonomous engine

```bash
rm -rf lib/ai/autonomous/   # 1,536 سطر
# يحتوي على:
# - index.ts (630 سطر)
# - action-executor.ts (314 سطر)
# - anomaly-detector.ts (255 سطر)
# - monitors/rating-monitor.ts (167 سطر)
# - monitors/review-monitor.ts (170 سطر)
```

### 2c: شيل الـ autonomous من inngest route

**ملف:** `app/api/inngest/route.ts`

**احذف هاي الـ imports:**

```typescript
// شيل هاد الـ import
import {
  autonomousAgentScheduler,
  autonomousLocationCheck,
  autonomousActionExecutor,
  triggerAutonomousCheck,
  handleNewReview,
} from "./autonomous-agent"; // أو من index
```

**احذف هاي الأسطر من الـ functions array:**

```typescript
// شيل هاي الـ 6 أسطر
    // Phase 3: Autonomous Agent
    autonomousAgentScheduler,
    autonomousLocationCheck,
    autonomousActionExecutor,
    triggerAutonomousCheck,
    handleNewReview,
```

### 2d: شيل autonomous toggle من Settings page

**ملف:** `app/(dashboard)/dashboard/locations/[id]/settings/settings-client.tsx`

- فيه 42 reference للـ "autonomous"
- شيل كل قسم الـ autonomous settings (toggle + description)
- أو خلّيه بس disabled مع "Coming Soon" label

### 2e: شيل autonomous من locations action

**ملف:** `app/actions/locations.ts`

- فيه 6 references للـ autonomous
- شيل أي autonomous-related fields من الـ location update action

---

## الجزء 3: تنظيف `lib/inngest/functions/index.ts`

**هاد الملف لازم يصير بس الـ exports المستعملة:**

```typescript
// lib/inngest/functions/index.ts - بعد التنظيف
export { cronScheduler } from "./cron-scheduler";
export { syncLocations } from "./sync-locations";
export { syncReviews } from "./sync-reviews";
export { syncLocationMedia } from "./sync-media";
export { syncOrchestrator } from "./sync-orchestrator";
export { syncLocationDna } from "./sync-location-dna";
export { syncLocationKb } from "./sync-location-kb";
export { processReviewsAI } from "./ai-processor";
export { publishPost, handleScheduledPost, deletePost } from "./post-publisher";
export { syncPosts } from "./sync-posts";
export { processMemoryLearning } from "./memory-processor";
export { analyzeReviewJob, batchAnalyzeReviews } from "./review-analyzer";
export { batchGenerateReplies } from "./batch-reply";
export { generateDailyBrief } from "./generate-daily-brief";
```

**كل شي ثاني يتحذف من الـ exports:**

- ❌ Phase 3: Autonomous Agent exports
- ❌ Phase 4: Predictive Intelligence
- ❌ Phase 5: Competitive Intelligence exports
- ❌ Phase 6: Notifications exports
- ❌ Phase 7: Embedding Processor exports
- ❌ Phase 8: Overview Automation exports (ما عدا generateDailyBrief)
- ❌ Admin exports (monitorSystemHealth, cleanupOldLogs, etc.)

---

## التحقق

```bash
# تأكد ما في imports مكسورة
grep -rn "autonomous-agent\|competitive\|detect-events\|embedding-processor\|generate-reports\|monitor-system-health\|notifications\|overview-automation\|predictions\|send-critical-alert\|send-daily-summary\|cleanup-old-logs" --include="*.ts" --include="*.tsx" lib/inngest/ app/api/inngest/

# تأكد ما في reference للـ autonomous
grep -rn "autonomous" --include="*.ts" --include="*.tsx" app/ lib/ components/ | grep -v "node_modules\|TODO"
```

- [ ] تم حذف 11 ملف inngest غير مسجل
- [ ] تم حذف autonomous-agent.ts
- [ ] تم حذف lib/ai/autonomous/
- [ ] تم تنظيف inngest route
- [ ] تم تنظيف inngest/functions/index.ts
- [ ] تم تنظيف settings page
- [ ] تم تنظيف locations action
- [ ] `npm run build` ناجح
