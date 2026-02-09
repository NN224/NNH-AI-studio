# STEP 1: حذف الكود الميت 🗑️

## القاعدة

> إذا الملف ما إله ولا import واحد من frontend أو من ملف مستعمل → **يتحذف**
> Git history يحفظ كل شي. لا تخاف من الحذف.

## الترتيب

1. [01-dead-api-routes.md](./01-dead-api-routes.md) - 7 routes، 967 سطر
2. [02-dead-services.md](./02-dead-services.md) - 3 services، 456 سطر
3. [03-dead-ai-modules.md](./03-dead-ai-modules.md) - 2 مجلدات، 2,119 سطر
4. [04-dead-inngest-functions.md](./04-dead-inngest-functions.md) - 11 ملف، 2,324 سطر
5. [05-dead-ai-tools.md](./05-dead-ai-tools.md) - 3 tool files بدون backend
6. [06-dead-actions.md](./06-dead-actions.md) - 1 action file

## بعد ما تخلص

```bash
# تأكد المشروع يعمل build بدون أخطاء
npm run build

# ابحث عن أي import مكسور
grep -rn "from.*autonomous\|from.*competitive\|from.*predictions" --include="*.ts" --include="*.tsx" app/ lib/ components/
```

## ⚠️ تنبيه

لا تنسى تشيل الـ imports من الملفات اللي بتستورد من الملفات المحذوفة.
كل ملف تحت فيه القائمة الدقيقة للـ imports اللي لازم تتشال.
