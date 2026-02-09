# 03: Build & Smoke Test 🏗️

## 1. Build Test

```bash
cd /Users/nabel/Projects/nnh-ai-studio

# تنظيف الـ cache
rm -rf .next

# Build كامل
npm run build
```

**المطلوب:** 0 errors. Warnings مقبولة بس errors لا.

## 2. TypeScript Check

```bash
npx tsc --noEmit
```

**المطلوب:** 0 type errors.

## 3. Lint Check

```bash
npm run lint
```

## 4. Import Check

```bash
# ابحث عن أي import لملف غير موجود
grep -rn "from.*@/" --include="*.ts" --include="*.tsx" app/ lib/ components/ | while read line; do
  file=$(echo "$line" | grep -oP '(?<=from ["\x27]@/).*(?=["\x27])' | head -1)
  [ -n "$file" ] && [ ! -f "$file.ts" ] && [ ! -f "$file.tsx" ] && [ ! -f "$file/index.ts" ] && [ ! -f "$file/index.tsx" ] && echo "⚠️  BROKEN: $line"
done
```

## 5. Dev Server Test

```bash
npm run dev
```

ثم افتح بالـ browser:

- [ ] `http://localhost:3000` - الصفحة الرئيسية تفتح
- [ ] Dashboard يفتح بدون errors
- [ ] تاب AI Assistant ظاهر ويفتح
- [ ] الـ Chat يشتغل (رسالة + رد)
- [ ] Console بالـ browser بدون errors حمراء

## 6. Git Commit

بعد ما كل شي ناجح:

```bash
git add -A
git commit -m "chore: remove ~6500 lines of dead code, connect disconnected features

- Delete 7 dead API routes (967 lines)
- Delete 3 dead services (456 lines)
- Delete 2 dead AI modules (2,119 lines)
- Delete 12 dead inngest functions (2,869 lines)
- Delete 3 dead AI tool files
- Delete autonomous system (no UI existed)
- Remove dead action file
- Add AI Assistant tab
- Connect PendingApprovalsBanner to Reviews + Posts
- Add semantic router visibility in chat
- Add tool UI cards for analytics, alerts, notifications"
```

---

## 🎉 مبروك!

إذا وصلت لهون وكل الـ checks ناجحة:

- **صفر dead code**
- **صفر features مخفية**
- **كل شي العميل يقدر يوصله**
- **الـ codebase أنظف بـ 6,500+ سطر**
