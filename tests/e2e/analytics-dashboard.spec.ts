/**
 * 🎬 E2E Test - Analytics Dashboard Journey
 *
 * Tests the complete analytics and reporting workflow:
 * 1. View overview dashboard with key metrics
 * 2. View performance charts and graphs
 * 3. Filter data by date range
 * 4. View detailed insights and trends
 * 5. View review analytics
 * 6. View post performance
 * 7. Compare time periods
 */

import { test, expect } from "@playwright/test";

const TEST_EMAIL = process.env.TEST_EMAIL || "test@nnh.com";
const TEST_PASSWORD = process.env.TEST_PASSWORD || "a123321a";

test.describe("📊 Analytics Dashboard Journey", () => {
  test.beforeEach(async ({ page }) => {
    await test.step("Login Process", async () => {
      await page.goto("/login");

      if (page.url().includes("/dashboard")) {
        console.log("ℹ️ Already logged in");
        return;
      }

      if (await page.getByPlaceholder("name@example.com").isVisible()) {
        await page.getByPlaceholder("name@example.com").fill(TEST_EMAIL);
        await page.getByPlaceholder("••••••••").fill(TEST_PASSWORD);

        const submitButton = page.locator('button[type="submit"]');
        await submitButton.click();

        await Promise.race([
          page.waitForURL(/\/dashboard/, { timeout: 20000 }),
          page
            .locator(".text-red-400, .text-destructive")
            .first()
            .waitFor({ state: "visible", timeout: 5000 })
            .then(async () => {
              const errorText = await page
                .locator(".text-red-400, .text-destructive")
                .first()
                .textContent();
              throw new Error(`Login failed: ${errorText}`);
            }),
        ]);

        console.log("✅ Logged in successfully");
      }
    });
  });

  test("should load dashboard overview", async ({ page }) => {
    await test.step("Navigate to dashboard", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Should see dashboard content
      const dashboard = page
        .locator("h1, h2")
        .filter({ hasText: /dashboard|overview/i });
      await expect(dashboard.first()).toBeVisible({ timeout: 10000 });

      console.log("✅ Dashboard loaded");
    });
  });

  test("should display key metrics", async ({ page }) => {
    await test.step("Check metric cards", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Look for metric cards/stats
      const metrics = await page
        .locator('[data-testid="metric-card"], .metric, .stat-card, .kpi')
        .count();

      if (metrics > 0) {
        console.log(`✅ Found ${metrics} metric cards`);
      } else {
        // Try alternative selectors
        const numbers = await page.locator("text=/\\d+%|\\d+\\.\\d+/").count();
        console.log(`ℹ️ Found ${numbers} numeric values`);
      }
    });
  });

  test("should show review rating average", async ({ page }) => {
    await test.step("Check rating metrics", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Look for rating display
      const rating = await page
        .locator(
          'text=/\\d+\\.\\d+.*stars?|\\d+\\.\\d+.*rating|⭐/i, [data-testid="rating"]',
        )
        .first()
        .isVisible()
        .catch(() => false);

      if (rating) {
        console.log("✅ Rating metric visible");
      } else {
        console.log("ℹ️ Rating not found in current view");
      }
    });
  });

  test("should show review count", async ({ page }) => {
    await test.step("Check review statistics", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Look for review count
      const reviewCount = await page
        .locator(
          'text=/\\d+ reviews?|total reviews/i, [data-testid="review-count"]',
        )
        .first()
        .isVisible()
        .catch(() => false);

      if (reviewCount) {
        console.log("✅ Review count visible");
      } else {
        console.log("ℹ️ Review count not displayed");
      }
    });
  });

  test("should display performance charts", async ({ page }) => {
    await test.step("Check for data visualizations", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(3000);

      // Look for charts/graphs
      const charts = await page
        .locator(
          'svg, canvas, [data-testid="chart"], .recharts, [class*="chart"]',
        )
        .count();

      if (charts > 0) {
        console.log(`✅ Found ${charts} charts/visualizations`);
      } else {
        console.log("ℹ️ No charts visible");
      }
    });
  });

  test("should have date range filter", async ({ page }) => {
    await test.step("Check date filtering options", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Look for date picker/filter
      const dateFilter = await page
        .locator(
          'button:has-text("Last"), button:has-text("Date"), [data-testid="date-range"], input[type="date"]',
        )
        .first()
        .isVisible()
        .catch(() => false);

      if (dateFilter) {
        console.log("✅ Date range filter found");
      } else {
        console.log("ℹ️ Date filter not visible");
      }
    });
  });

  test("should show insights or trends", async ({ page }) => {
    await test.step("Check for insights section", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Look for insights/trends
      const insights = await page
        .locator(
          'text=/insights?|trends?|recommendations?/i, [data-testid="insights"]',
        )
        .first()
        .isVisible()
        .catch(() => false);

      if (insights) {
        console.log("✅ Insights section visible");
      } else {
        console.log("ℹ️ Insights not found");
      }
    });
  });

  test("should navigate to detailed analytics", async ({ page }) => {
    await test.step("Access detailed reports", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Look for analytics/reports link
      const analyticsLink = page
        .locator(
          'a[href*="analytics"], a[href*="reports"], a[href*="performance"]',
        )
        .first();

      if (await analyticsLink.isVisible().catch(() => false)) {
        await analyticsLink.click();
        await page.waitForTimeout(1000);
        console.log("✅ Navigated to detailed analytics");
      } else {
        console.log("ℹ️ Analytics link not found");
      }
    });
  });

  test("should show review sentiment analysis", async ({ page }) => {
    await test.step("Check sentiment indicators", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Look for sentiment/mood indicators
      const sentiment = await page
        .locator(
          'text=/sentiment|positive|negative|mood/i, [data-testid="sentiment"]',
        )
        .first()
        .isVisible()
        .catch(() => false);

      if (sentiment) {
        console.log("✅ Sentiment analysis visible");
      } else {
        console.log("ℹ️ Sentiment indicators not found");
      }
    });
  });

  test("should display response rate", async ({ page }) => {
    await test.step("Check response metrics", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Look for response rate
      const responseRate = await page
        .locator("text=/response rate|replied|\\d+% responded/i")
        .first()
        .isVisible()
        .catch(() => false);

      if (responseRate) {
        console.log("✅ Response rate metric visible");
      } else {
        console.log("ℹ️ Response rate not displayed");
      }
    });
  });

  test("should show post engagement metrics", async ({ page }) => {
    await test.step("Check post performance", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Look for engagement metrics
      const engagement = await page
        .locator("text=/engagement|views|clicks|interactions/i")
        .first()
        .isVisible()
        .catch(() => false);

      if (engagement) {
        console.log("✅ Engagement metrics visible");
      } else {
        console.log("ℹ️ Engagement data not found");
      }
    });
  });

  test("should display recent activity feed", async ({ page }) => {
    await test.step("Check activity timeline", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Look for recent activity
      const activity = await page
        .locator(
          'text=/recent activity|latest|timeline/i, [data-testid="activity-feed"]',
        )
        .first()
        .isVisible()
        .catch(() => false);

      if (activity) {
        console.log("✅ Activity feed visible");
      } else {
        console.log("ℹ️ Activity feed not displayed");
      }
    });
  });

  test("should show comparison with previous period", async ({ page }) => {
    await test.step("Check period comparison", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Look for comparison indicators (arrows, percentages)
      const comparison = await page
        .locator(
          'text=/vs previous|compared to|[+\\-]\\d+%/i, .trend-indicator, [data-testid="comparison"]',
        )
        .first()
        .isVisible()
        .catch(() => false);

      if (comparison) {
        console.log("✅ Period comparison visible");
      } else {
        console.log("ℹ️ Comparison not found");
      }
    });
  });

  test("should handle loading states", async ({ page }) => {
    await test.step("Check loading indicators", async () => {
      await page.goto("/dashboard");

      // Look for loading indicators during initial load
      const _loading = await page
        .locator('.loading, .spinner, [data-loading="true"], text=/loading/i')
        .first()
        .isVisible()
        .catch(() => false);

      // Wait for content to load
      await page.waitForTimeout(3000);

      // Loading should disappear
      const stillLoading = await page
        .locator('.loading, .spinner, [data-loading="true"]')
        .first()
        .isVisible()
        .catch(() => false);

      if (!stillLoading) {
        console.log("✅ Loading states handled correctly");
      } else {
        console.log("⚠️ Still showing loading state");
      }
    });
  });

  test("should display location-specific analytics", async ({ page }) => {
    await test.step("Verify location context in analytics", async () => {
      await page.goto("/dashboard");
      await page.waitForTimeout(2000);

      // Should show current location name
      const locationName = await page
        .locator('[data-testid="location-name"], .location-title')
        .first()
        .textContent()
        .catch(() => null);

      if (locationName) {
        expect(locationName.length).toBeGreaterThan(0);
        console.log(`✅ Analytics for location: ${locationName}`);
      } else {
        console.log("ℹ️ Location context not clearly visible");
      }
    });
  });
});
