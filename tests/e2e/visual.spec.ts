/**
 * Visual Regression Tests - NNH AI Studio
 * Using Playwright built-in screenshot comparison
 */

import { test, expect } from "@playwright/test";

test.describe("Visual Regression Tests", () => {
  test.describe("Public Pages", () => {
    test("Homepage visual regression", async ({ page }) => {
      await page.goto("/");
      await page.waitForLoadState("networkidle");

      await expect(page).toHaveScreenshot("homepage.png", {
        maxDiffPixels: 100,
        fullPage: true,
      });
    });

    test("Login page visual regression", async ({ page }) => {
      await page.goto("/login");
      await page.waitForLoadState("networkidle");

      await expect(page).toHaveScreenshot("login.png", {
        maxDiffPixels: 100,
      });
    });

    test("Changelog page visual regression", async ({ page }) => {
      await page.goto("/changelog");
      await page.waitForLoadState("networkidle");

      await expect(page).toHaveScreenshot("changelog.png", {
        maxDiffPixels: 150,
        fullPage: true,
      });
    });
  });

  test.describe("Dashboard Pages", () => {
    test.use({
      storageState: "tests/e2e/.auth/user.json",
    });

    test("Dashboard overview visual regression", async ({ page }) => {
      await page.goto("/dashboard");
      await page.waitForLoadState("networkidle");

      // Wait for data to load
      await page.waitForTimeout(1000);

      await expect(page).toHaveScreenshot("dashboard.png", {
        maxDiffPixels: 200,
        fullPage: true,
      });
    });

    test("Reviews page visual regression", async ({ page }) => {
      await page.goto("/dashboard/reviews");
      await page.waitForLoadState("networkidle");

      await expect(page).toHaveScreenshot("reviews.png", {
        maxDiffPixels: 200,
      });
    });
  });

  test.describe("Components", () => {
    test("AI Sidebar visual regression", async ({ page }) => {
      await page.goto("/dashboard");
      await page.waitForLoadState("networkidle");

      // Locate sidebar
      const sidebar = page.locator('[data-testid="ai-sidebar"]');

      if (await sidebar.isVisible()) {
        await expect(sidebar).toHaveScreenshot("ai-sidebar.png", {
          maxDiffPixels: 50,
        });
      }
    });
  });

  test.describe("Responsive Design", () => {
    test("Mobile homepage", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto("/");
      await page.waitForLoadState("networkidle");

      await expect(page).toHaveScreenshot("homepage-mobile.png", {
        maxDiffPixels: 100,
      });
    });

    test("Tablet dashboard", async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.goto("/dashboard");
      await page.waitForLoadState("networkidle");

      await expect(page).toHaveScreenshot("dashboard-tablet.png", {
        maxDiffPixels: 150,
      });
    });
  });

  test.describe("Dark/Light Mode", () => {
    test("Dark mode homepage", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.goto("/");
      await page.waitForLoadState("networkidle");

      await expect(page).toHaveScreenshot("homepage-dark.png", {
        maxDiffPixels: 100,
      });
    });

    test("Light mode homepage", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto("/");
      await page.waitForLoadState("networkidle");

      await expect(page).toHaveScreenshot("homepage-light.png", {
        maxDiffPixels: 100,
      });
    });
  });
});
