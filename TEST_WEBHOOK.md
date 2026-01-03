# دليل اختبار SEO Rank Tracker (Async Webhook)

## 1. تطبيق الـ Migration

```bash
# تطبيق التغييرات على قاعدة البيانات
npx drizzle-kit push
```

أو استخدم Supabase Dashboard لتطبيق الملف:
`drizzle/0015_add_keyword_task_tracking.sql`

## 2. التحقق من الـ Schema

```sql
-- في Supabase SQL Editor
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'keywords' 
AND column_name IN ('last_task_id', 'task_status');
```

يجب أن ترى:
- `last_task_id` (text)
- `task_status` (task_status enum)

## 3. اختبار إنشاء Task (من UI)

1. افتح `/dashboard/locations/[id]/rank-tracker`
2. أضف keyword جديد أو اضغط "Refresh" على keyword موجود
3. تحقق من Console Logs - يجب أن ترى:
   ```
   ✅ [Rank Check] Task Created (Async)
   ```
4. تحقق من قاعدة البيانات:
   ```sql
   SELECT id, term, last_task_id, task_status, current_rank
   FROM keywords
   WHERE last_task_id IS NOT NULL
   ORDER BY updated_at DESC
   LIMIT 5;
   ```
   - `last_task_id` يجب أن يكون موجود
   - `task_status` يجب أن يكون `'pending'`

## 4. اختبار Webhook (اختياري - محاكاة)

استخدم curl لمحاكاة webhook من DataForSEO:

```bash
# استبدل TASK_ID و KEYWORD_ID بالقيم الفعلية
curl -X POST http://localhost:5050/api/webhooks/dataforseo \
  -H "Content-Type: application/json" \
  -d '{
    "version": "0.1.20240101",
    "status_code": 20000,
    "status_message": "Ok.",
    "time": "1.2345",
    "cost": 0.1,
    "tasks_count": 1,
    "tasks_error": 0,
    "tasks": [{
      "id": "TASK_ID_HERE",
      "status_code": 20000,
      "status_message": "Ok.",
      "time": "1.2345",
      "cost": 0.1,
      "result_count": 1,
      "path": ["v3", "serp", "google", "organic", "task_post"],
      "data": [{
        "api": "serp",
        "function": "task_post",
        "se": "google",
        "se_type": "organic",
        "language_code": "en",
        "location_code": 2826,
        "location_name": "Dubai,United Arab Emirates",
        "keyword": "test keyword",
        "device": "desktop",
        "os": "windows"
      }],
      "result": [{
        "type": "organic",
        "se_type": "organic",
        "check_url": "https://www.google.com/search?q=test",
        "datetime": "2024-01-01 12:00:00",
        "datetime_difference": 0,
        "items": [{
          "type": "organic",
          "rank_group": 1,
          "rank_absolute": 1,
          "position": "1",
          "xpath": "/div[1]",
          "domain": "example.com",
          "title": "Test",
          "url": "https://example.com"
        }]
      }]
    }]
  }'
```

## 5. مراقبة Logs

راقب Terminal logs أثناء العملية:

```bash
# يجب أن ترى:
🔍 [Rank Check] Starting (Async)
✅ [Rank Check] Task Created (Async)

# عندما يأتي webhook:
📥 [DataForSEO Webhook] Received
✅ [DataForSEO Webhook] Processed successfully
```

## 6. التحقق النهائي

بعد وصول webhook (عادة خلال 1-5 دقائق):

```sql
SELECT 
  id,
  term,
  last_task_id,
  task_status,
  current_rank,
  previous_rank,
  last_check
FROM keywords
WHERE last_task_id IS NOT NULL
ORDER BY updated_at DESC
LIMIT 5;
```

يجب أن ترى:
- `task_status` = `'completed'` أو `'failed'`
- `current_rank` يحتوي على الرتبة (أو NULL إذا لم تُوجد)
- `last_check` محدث

## ملاحظات مهمة

1. **Webhook URL**: تأكد أن `NEXT_PUBLIC_APP_URL` مضبوط في `.env.local`
   - للـ Development: `http://localhost:5050`
   - للـ Production: `https://nnh.ae`

2. **DataForSEO**: Webhook سيأتي فقط إذا كان DataForSEO يستطيع الوصول لـ URL
   - للـ Development: استخدم ngrok أو expose port
   - للـ Production: يجب أن يكون URL publicly accessible

3. **Timeout**: النظام الآن async - لا timeout!
   - Task يُنشأ فوراً
   - النتائج تأتي عبر webhook لاحقاً
