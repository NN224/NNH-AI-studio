# 🚀 NNH AI Studio - CI/CD Setup Guide

## ✅ ما تم إنشاؤه

```
📁 .github/workflows/
   └── ci.yml                 # 🔄 GitHub Actions Pipeline

📁 scripts/
   ├── pre-deploy-audit.ts    # 🔍 Local audit script
   └── setup-husky.sh         # 🐺 Git hooks setup

📁 tests/
   ├── setup.ts               # 🧪 Jest setup
   ├── unit/
   │   └── example.test.ts    # 🧪 Example unit test
   └── e2e/
       └── golden-path.spec.ts # 🎭 Example E2E test

📄 jest.config.ts             # 🧪 Jest configuration
📄 playwright.config.ts       # 🎭 Playwright configuration
📄 railway.toml               # 🚂 Railway deployment config
```

---

## 🛠️ خطوات الإعداد (قم بتنفيذها مرة واحدة)

### 1️⃣ تثبيت الـ Dependencies

```bash
pnpm add -D @testing-library/jest-dom @testing-library/react @testing-library/user-event
pnpm add -D @playwright/test
pnpm add -D husky lint-staged
```

### 2️⃣ إعداد Husky (Pre-commit hooks)

```bash
# تشغيل سكربت الإعداد
chmod +x scripts/setup-husky.sh
./scripts/setup-husky.sh
```

### 3️⃣ تثبيت Playwright Browsers

```bash
pnpm exec playwright install
```

---

## 🔐 إعداد GitHub Secrets

اذهب إلى: **GitHub Repo → Settings → Secrets and variables → Actions**

أضف هذه الـ Secrets:

| Secret Name | الوصف |
|-------------|-------|
| `RAILWAY_TOKEN` | من Railway Dashboard → Account → Tokens |
| `RAILWAY_SERVICE_ID` | من Railway → Project → Settings |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Anon Key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Service Role Key |
| `TEST_SUPABASE_URL` | (اختياري) للـ Testing |
| `TEST_SUPABASE_ANON_KEY` | (اختياري) للـ Testing |

---

## 🚂 إعداد Railway

### 1. إنشاء مشروع جديد

```bash
# تثبيت Railway CLI
npm install -g @railway/cli

# تسجيل الدخول
railway login

# ربط المشروع
railway link
```

### 2. إضافة Environment Variables في Railway

اذهب إلى Railway Dashboard → Variables وأضف:

```env
NODE_ENV=production
NEXT_PUBLIC_SUPABASE_URL=xxx
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxx
SUPABASE_SERVICE_ROLE_KEY=xxx
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
INNGEST_SIGNING_KEY=xxx
INNGEST_EVENT_KEY=xxx
# ... باقي المتغيرات
```

### 3. الحصول على Railway Token

1. اذهب إلى https://railway.app/account/tokens
2. أنشئ token جديد
3. انسخه وأضفه كـ GitHub Secret باسم `RAILWAY_TOKEN`

### 4. الحصول على Service ID

```bash
railway status
# انسخ الـ Service ID
```

---

## 🔄 كيف يعمل الـ Pipeline

```
┌─────────────────────────────────────────────────────────────────────┐
│                         PUSH TO GITHUB                               │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│  🔍 QUALITY CHECKS                                                   │
│  ├── TypeScript Compilation                                         │
│  ├── ESLint                                                         │
│  └── Prettier                                                       │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                    ┌─────────────┼─────────────┐
                    ▼             ▼             ▼
              ┌──────────┐ ┌──────────┐ ┌──────────┐
              │ 🧪 Tests │ │ 🎭 E2E   │ │ 🔒 Security│
              └──────────┘ └──────────┘ └──────────┘
                    │             │             │
                    └─────────────┼─────────────┘
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│  🏗️ BUILD                                                           │
│  └── next build                                                     │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼ (main branch only)
┌─────────────────────────────────────────────────────────────────────┐
│  🚀 DEPLOY TO RAILWAY                                               │
│  └── https://dev.nnh.ae                                             │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 📋 الأوامر المتاحة

### فحص محلي
```bash
pnpm audit              # فحص شامل
pnpm audit:quick        # فحص سريع (بدون build)
pnpm audit:fix          # إصلاح تلقائي
pnpm audit:verbose      # تفاصيل كاملة
```

### اختبارات
```bash
pnpm test               # Unit tests
pnpm test:watch         # Watch mode
pnpm test:coverage      # مع Coverage
pnpm test:e2e           # E2E tests
pnpm test:e2e:headed    # E2E مع متصفح مرئي
pnpm test:all           # كل الاختبارات
```

### Build & Deploy
```bash
pnpm build              # Build locally
pnpm start              # Run production build
railway up              # Deploy to Railway manually
```

---

## ✅ قائمة التحقق قبل الـ Deploy

```
□ pnpm audit            ← يجب أن يمر بدون errors
□ pnpm test             ← يجب أن يمر
□ pnpm build            ← يجب أن ينجح
□ GitHub Secrets        ← تم إضافتها
□ Railway Variables     ← تم إضافتها
□ git push              ← الـ Pipeline سيعمل تلقائياً
```

---

## 🎯 النتيجة النهائية

عندما تعمل `git push` إلى main:

1. ✅ GitHub Actions يفحص الكود تلقائياً
2. ✅ إذا نجح، يعمل deploy تلقائي لـ Railway
3. ✅ الموقع يصير live على https://dev.nnh.ae

**لا حاجة لتشغيل أي شيء يدوياً! 🚀**

---

## 🆘 حل المشاكل

### الـ Pipeline فشل
1. اذهب لـ GitHub → Actions
2. اضغط على الـ Run الفاشل
3. شوف أي step فشل
4. اقرأ الـ error وأصلحه

### Railway لا يعمل deploy
1. تأكد من `RAILWAY_TOKEN` صحيح
2. تأكد من `RAILWAY_SERVICE_ID` صحيح
3. جرب `railway up` محلياً

### الـ Tests تفشل
```bash
# شغلها محلياً وشوف الـ error
pnpm test --verbose
pnpm test:e2e --debug
```

---

## 📚 روابط مفيدة

- [Railway Docs](https://docs.railway.app/)
- [GitHub Actions Docs](https://docs.github.com/en/actions)
- [Playwright Docs](https://playwright.dev/)
- [Jest Docs](https://jestjs.io/)
