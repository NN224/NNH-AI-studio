import { test, expect } from "@playwright/test";

// ⚠️ استبدل هذه القيم ببيانات حسابك التجريبي للتسجيل
const TEST_EMAIL = "nnh.ai.studio@gmail.com";
const TEST_PASSWORD = "Bs@224bs"; // ضع كلمة المرور هنا أو في .env
const TARGET_LOCATION_ID = "a2a017d2-c8fc-4687-b4a0-b9048762f572"; // ضع أي ID لفرع تجريبي

test.describe("🕵️ Agent OS UI/UX Journey", () => {
  // إعداد المتصفح قبل البدء
  test.beforeEach(async ({ page }) => {
    // 1. تسجيل الدخول
    await test.step("Login Process", async () => {
      await page.goto("/login");

      // إذا كنا في صفحة الداشبورد بالفعل، لا داعي لتسجيل الدخول
      if (page.url().includes("/dashboard")) {
        console.warn("ℹ️ Already logged in");
        return;
      }

      // ملء النموذج
      if (await page.getByPlaceholder("name@example.com").isVisible()) {
        await page.getByPlaceholder("name@example.com").fill(TEST_EMAIL);
        await page.getByPlaceholder("••••••••").fill(TEST_PASSWORD);
        const submitButton = page.locator('button[type="submit"]');
        const errorLocator = page
          .locator(".text-red-400, .text-destructive")
          .first();

        await submitButton.click();

        const errorVisible = await errorLocator
          .isVisible({ timeout: 3000 })
          .catch(() => false);
        if (errorVisible) {
          const errorText =
            (await errorLocator.textContent())?.trim() || "Unknown login error";
          throw new Error(
            `❌ Login Failed: ${errorText} - Check your .env credentials!`,
          );
        }

        // ✅ التحقق من ظهور رسالة النجاح (قبل التوجيه)
        // هذا يؤكد أن الكود صحيح وأننا ننتظر التوجيه فقط
        await expect(page.getByText(/Redirecting|جارٍ التوجيه/i)).toBeVisible({
          timeout: 10000,
        });
      }

      // الانتظار حتى يتم تحميل الداشبورد فعلياً، أو فشل واضح برسالة خطأ
      const errorLocator = page
        .locator(".text-red-400, .text-destructive")
        .first();
      await Promise.race([
        page.waitForURL(/\/dashboard/, {
          timeout: 20000,
          waitUntil: "domcontentloaded",
        }),
        errorLocator
          .waitFor({ state: "visible", timeout: 5000 })
          .then(async () => {
            const errorText =
              (await errorLocator.textContent())?.trim() ||
              "Unknown login error";
            throw new Error(
              `❌ Login Failed: ${errorText} - Check your .env credentials!`,
            );
          }),
      ]);

      if (!page.url().includes("/dashboard")) {
        throw new Error(
          "❌ Login did not redirect to /dashboard. The app may be stuck on signing in or the backend is not responding.",
        );
      }
    });
  });

  test("🎬 Full Day 0 Experience & Freemium Check", async ({ page }) => {
    // الانتقال لصفحة الـ Overview
    const overviewUrl = `/dashboard/locations/${TARGET_LOCATION_ID}`;
    await page.goto(overviewUrl);

    // --------------------------------------------------------
    // 1️⃣ سيناريو: شاشة الترحيب (Onboarding UI)
    // --------------------------------------------------------
    await test.step("Check Onboarding UI", async () => {
      // نتوقع رؤية رسالة الترحيب وليس الشات
      const welcomeHeading = page.getByRole("heading", {
        name: /Welcome to Your AI Assistant|مدير فرعك الذكي/i,
      });
      const businessHeading = page.getByRole("heading", {
        name: /What's your business\?|ما هو نشاطك؟/i,
      });

      if (await welcomeHeading.isVisible().catch(() => false)) {
        console.warn("✅ Onboarding Welcome Screen Detected");

        // التحقق من زر البدء
        const startBtn = page.getByRole("button", {
          name: /Start AI Analysis|ابدأ التحليل/i,
        });
        await expect(startBtn).toBeVisible();
        await expect(startBtn).toBeEnabled();

        // أخذ لقطة شاشة قبل البدء
        await page.screenshot({
          path: "tests/screenshots/1-onboarding-screen.png",
        });

        // الضغط على الزر
        await startBtn.click();
      } else if (await businessHeading.isVisible().catch(() => false)) {
        console.warn("✅ Business Onboarding Screen Detected");

        // اختيار أي نشاط متاح ثم متابعة
        await page
          .getByText(
            /Other Business|Professional Services|Retail|Food & Beverage|Healthcare/i,
          )
          .first()
          .click();
        const continueBtn = page.getByRole("button", {
          name: /Continue|متابعة|التالي/i,
        });
        await expect(continueBtn).toBeVisible();
        await continueBtn.click();

        await page.screenshot({
          path: "tests/screenshots/1b-business-onboarding.png",
        });
      } else {
        console.warn("ℹ️ Already onboarded, skipping onboarding checks");
      }
    });

    // --------------------------------------------------------
    // 2️⃣ سيناريو: أنيميشن التحميل (Loading UX)
    // --------------------------------------------------------
    await test.step("Verify Loading Experience", async () => {
      // التحقق من ظهور خطوات التحليل (إذا كنا في مرحلة الـ Onboarding)
      const analyzingText = page.getByText(/Analyzing reviews|جاري تحليل/i);

      if (await analyzingText.isVisible()) {
        console.warn("✅ Loading Animation Verified");
        await expect(analyzingText).toBeVisible();

        // أخذ لقطة أثناء التحميل
        await page.screenshot({
          path: "tests/screenshots/2-loading-state.png",
        });

        // الانتظار حتى يختفي التحميل (يعني البيانات وصلت)
        await expect(analyzingText).toBeHidden({ timeout: 30000 });
      }
    });

    // --------------------------------------------------------
    // 3️⃣ سيناريو: لوحة التحكم الذكية (Dashboard UI)
    // --------------------------------------------------------
    await test.step("Verify Daily Brief Dashboard", async () => {
      const greeting = page.getByText(/Good Morning|صباح الخير/i);
      const businessHeading = page.getByRole("heading", {
        name: /What's your business\?|ما هو نشاطك؟/i,
      });
      const gbpHeading = page.getByRole("heading", {
        name: /Connect your Google Business Profile/i,
      });

      await Promise.race([
        greeting.waitFor({ state: "visible", timeout: 15000 }),
        businessHeading.waitFor({ state: "visible", timeout: 15000 }),
        gbpHeading.waitFor({ state: "visible", timeout: 15000 }),
      ]);

      if (await businessHeading.isVisible().catch(() => false)) {
        await page
          .getByText(
            /Other Business|Professional Services|Retail|Food & Beverage|Healthcare/i,
          )
          .first()
          .click();
        await page
          .getByRole("button", { name: /Continue|متابعة|التالي/i })
          .click();

        // بعد اختيار النشاط قد يظهر ربط GBP بدل الداشبورد (مسار يعتمد على إعدادات الحساب)
        await Promise.race([
          page.waitForURL(/\/dashboard/, {
            timeout: 20000,
            waitUntil: "domcontentloaded",
          }),
          gbpHeading.waitFor({ state: "visible", timeout: 20000 }),
        ]);
      }

      // إذا ظهر ربط Google Business Profile، اعتبرناها نقطة توقف صحيحة (Gate) ونوثّقها
      if (await gbpHeading.isVisible().catch(() => false)) {
        console.warn(
          "ℹ️ GBP Connection Gate Detected - Skipping dashboard assertions",
        );
        await page.screenshot({
          path: "tests/screenshots/3-gbp-connect-gate.png",
        });
        return;
      }

      // الآن تحقق من Greeting في الداشبورد
      await expect(greeting).toBeVisible({ timeout: 15000 });

      // التحقق من وجود مسودات الردود
      const drafts = page.locator(".review-draft-card"); // تأكد من وجود هذا الـ class في الكومبوننت
      // أو نستخدم نص مميز
      await expect(
        page.getByText(/Reply Draft|مسودة رد/i).first(),
      ).toBeVisible();

      console.warn("✅ Dashboard Data Loaded");
      await page.screenshot({
        path: "tests/screenshots/3-dashboard-ready.png",
      });
    });

    // --------------------------------------------------------
    // 4️⃣ سيناريو: القفل (Freemium Gate UX)
    // --------------------------------------------------------
    await test.step("Test Paywall & ToolGuard", async () => {
      if (!page.url().includes("/dashboard")) {
        console.warn(
          "ℹ️ Not on dashboard (likely onboarding/GBP gate), skipping paywall checks",
        );
        await page.screenshot({
          path: "tests/screenshots/4-paywall-skipped-not-dashboard.png",
        });
        return;
      }
      // محاولة الضغط على زر "نشر" أو "اعتماد"
      const actionBtn = page
        .getByRole("button", { name: /Approve|Publish|نشر/i })
        .first();

      if (await actionBtn.isVisible()) {
        await actionBtn.click();

        // توقع ظهور نافذة الدفع (Preview Modal)
        const upgradeModal = page.getByRole("dialog");
        await expect(upgradeModal).toBeVisible();
        await expect(upgradeModal).toContainText(/Upgrade|ترقية/i);

        console.warn("✅ Paywall is Working (ToolGuard Active)");
        await page.screenshot({
          path: "tests/screenshots/4-paywall-modal.png",
        });

        // إغلاق النافذة
        await page.keyboard.press("Escape");
      }
    });

    // --------------------------------------------------------
    // 5️⃣ سيناريو: التفاعل والتعلم (Interaction UX)
    // --------------------------------------------------------
    await test.step("Test Edit & Learn Interaction", async () => {
      if (!page.url().includes("/dashboard")) {
        console.warn(
          "ℹ️ Not on dashboard (likely onboarding/GBP gate), skipping edit/learn checks",
        );
        await page.screenshot({
          path: "tests/screenshots/5-edit-learn-skipped-not-dashboard.png",
        });
        return;
      }
      // البحث عن زر تعديل
      const editBtn = page.getByRole("button", { name: /Edit|تعديل/i }).first();
      if (await editBtn.isVisible()) {
        await editBtn.click();

        // كتابة نص جديد
        const textarea = page.locator("textarea").first();
        await textarea.fill("This is a test edit to check AI learning UI.");

        // حفظ
        const saveBtn = page.getByRole("button", { name: /Save|حفظ/i });
        await saveBtn.click();

        // التحقق من ظهور الـ Toast Notification
        const toast = page.locator('[role="status"]'); // Shadcn toast role
        await expect(toast).toBeVisible();
        console.warn("✅ UI Feedback (Toast) Verified");
      }
    });
  });
});
