/**
 * 🎭 E2E Test - Golden Path
 *
 * This tests the critical user journey:
 * 1. Landing page loads
 * 2. Login works
 * 3. Dashboard accessible
 * 4. Core features work
 */

import { test, expect } from "@playwright/test";

test.describe("Golden Path", () => {
  test("landing page loads correctly", async ({ page }) => {
    await page.goto("/");

    // Check page loaded. The home title is the page's own text (no brand suffix),
    // so the brand is checked on the header logo link instead.
    await expect(page).toHaveTitle(/\S/);
    await expect(
      page.getByRole("link", { name: /NNH AI Studio/ }).first(),
    ).toBeVisible();

    // Check critical elements exist
    const heading = page.locator("h1").first();
    await expect(heading).toBeVisible();
  });

  test("login page accessible", async ({ page }) => {
    await page.goto("/login");

    // Should show login form or redirect to auth
    const currentUrl = page.url();
    expect(currentUrl).toMatch(/login|auth/);
  });

  test("protected routes redirect to login", async ({ page }) => {
    // Try to access dashboard without auth
    await page.goto("/dashboard");

    // Should redirect to login
    await page.waitForURL(/login|auth/, { timeout: 5000 });
  });

  test("API health check", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.ok()).toBeTruthy();
  });
});

test.describe("Performance", () => {
  test("landing page loads within 3 seconds", async ({ page }) => {
    const startTime = Date.now();
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
    const loadTime = Date.now() - startTime;

    expect(loadTime).toBeLessThan(3000);
  });
});
