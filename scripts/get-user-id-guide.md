# 🔍 كيفية الحصول على User ID

## الطريقة 1: من Supabase Dashboard (الأسهل)

### الخطوات:

1. **افتح Supabase Dashboard:**
   - اذهب إلى: https://supabase.com/dashboard
   - اختر مشروعك

2. **افتح SQL Editor:**
   - من القائمة الجانبية: **SQL Editor**
   - اضغط **New Query**

3. **شغّل هذا الـ Query:**
   ```sql
   SELECT id, email FROM auth.users ORDER BY created_at DESC;
   ```

4. **انسخ الـ ID:**
   - ستظهر قائمة بجميع المستخدمين
   - انسخ الـ `id` الخاص بك (UUID طويل)
   - مثال: `123e4567-e89b-12d3-a456-426614174000`

5. **استخدمه في insert-test-data.sql:**
   - افتح `scripts/insert-test-data.sql`
   - استبدل `'YOUR_USER_ID_HERE'` بالـ ID الذي نسخته
   - **مهم:** احتفظ بالعلامات الفردية `'...'`

---

## الطريقة 2: من الكود (إذا كان لديك حساب مسجل دخول)

### في Server Component:

```typescript
import { createClient } from '@/lib/supabase/server';

export default async function Page() {
  const supabase = await createClient();
  
  // Get current user
  const { data: { user } } = await supabase.auth.getUser();
  
  if (user) {
    console.log('User ID:', user.id);
    // Use this ID in your SQL script
  }
}
```

### في Client Component:

```typescript
'use client';
import { createClient } from '@/lib/supabase/client';
import { useEffect } from 'react';

export default function Page() {
  const supabase = createClient();
  
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        console.log('User ID:', user.id);
        // Use this ID in your SQL script
      }
    });
  }, []);
}
```

---

## الطريقة 3: إنشاء حساب جديد (إذا لم يكن لديك حساب)

### عبر Supabase Dashboard:

1. اذهب إلى **Authentication** → **Users**
2. اضغط **Add User** → **Create New User**
3. أدخل:
   - Email: `test@example.com`
   - Password: (اختر كلمة مرور)
4. بعد الإنشاء، انسخ الـ **User ID** من القائمة

### عبر الكود (Sign Up):

```typescript
const supabase = createClient();

const { data, error } = await supabase.auth.signUp({
  email: 'test@example.com',
  password: 'your-password',
});

if (data.user) {
  console.log('New User ID:', data.user.id);
  // Use this ID in your SQL script
}
```

---

## مثال كامل:

### قبل:
```sql
INSERT INTO profiles (id, email, full_name)
VALUES (
  'YOUR_USER_ID_HERE',  -- ❌ خطأ
  'test@example.com',
  'Test User'
);
```

### بعد:
```sql
INSERT INTO profiles (id, email, full_name)
VALUES (
  '123e4567-e89b-12d3-a456-426614174000',  -- ✅ صحيح
  'test@example.com',
  'Test User'
);
```

---

## ملاحظات مهمة:

⚠️ **الـ User ID يجب أن يطابق `auth.users.id`:**
- إذا كان `auth.users.id = 'abc-123'`
- فيجب أن يكون `profiles.id = 'abc-123'` أيضاً
- هذا ضروري ليعمل RLS بشكل صحيح

⚠️ **احتفظ بالعلامات الفردية:**
- ✅ صحيح: `'123e4567-e89b-12d3-a456-426614174000'`
- ❌ خطأ: `123e4567-e89b-12d3-a456-426614174000` (بدون علامات)

⚠️ **إذا لم يكن لديك حساب:**
- أنشئ حساب جديد أولاً
- ثم استخدم الـ ID الخاص به

---

## التحقق من الـ User ID:

بعد إدراج البيانات، تحقق من:

```sql
-- Check if profile matches auth user
SELECT 
  p.id as profile_id,
  p.email,
  u.id as auth_user_id,
  u.email as auth_email
FROM profiles p
LEFT JOIN auth.users u ON p.id::text = u.id::text;
```

إذا كانت `profile_id` و `auth_user_id` متطابقين، فكل شيء صحيح! ✅

