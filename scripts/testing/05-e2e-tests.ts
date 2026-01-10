#!/usr/bin/env tsx

/**
 * E2E Tests Runner
 *
 * يشغل End-to-End tests باستخدام Playwright:
 * - User flows كاملة
 * - Critical paths
 * - Admin dashboard flows
 */

import { exec } from "child_process";
import { promisify } from "util";
import chalk from "chalk";
import ora from "ora";

const execAsync = promisify(exec);

interface E2ETestResult {
  success: boolean;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  skippedTests: number;
  duration: number;
  browsers: string[];
  failedTestDetails: Array<{
    name: string;
    browser: string;
    error: string;
  }>;
}

class E2ETestRunner {
  private startTime: number = 0;
  private spinner = ora();

  /**
   * تشغيل Playwright Tests
   */
  async runPlaywrightTests(): Promise<{
    stdout: string;
    stderr: string;
    exitCode: number;
  }> {
    this.spinner.start("Running E2E tests...");

    try {
      const { stdout, stderr } = await execAsync(
        "pnpm test:e2e --reporter=json",
        { maxBuffer: 10 * 1024 * 1024 },
      );
      this.spinner.succeed("E2E tests completed");
      return { stdout, stderr, exitCode: 0 };
    } catch (error: any) {
      this.spinner.fail("Some E2E tests failed");
      return {
        stdout: error.stdout || "",
        stderr: error.stderr || "",
        exitCode: error.code || 1,
      };
    }
  }

  /**
   * تحليل نتائج Playwright
   */
  parsePlaywrightOutput(output: string): {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    browsers: string[];
    failedTests: Array<{ name: string; browser: string; error: string }>;
  } {
    const stats = {
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      browsers: [] as string[],
      failedTests: [] as Array<{
        name: string;
        browser: string;
        error: string;
      }>,
    };

    // استخراج الإحصائيات
    const passedMatch = output.match(/(\d+)\s+passed/);
    const failedMatch = output.match(/(\d+)\s+failed/);
    const skippedMatch = output.match(/(\d+)\s+skipped/);

    if (passedMatch) stats.passed = parseInt(passedMatch[1]);
    if (failedMatch) stats.failed = parseInt(failedMatch[1]);
    if (skippedMatch) stats.skipped = parseInt(skippedMatch[1]);
    stats.total = stats.passed + stats.failed + stats.skipped;

    // استخراج المتصفحات المستخدمة
    const browserMatch = output.match(/\[(chromium|firefox|webkit)\]/g);
    if (browserMatch) {
      stats.browsers = [
        ...new Set(browserMatch.map((b) => b.replace(/[\[\]]/g, ""))),
      ];
    }

    // استخراج الـ tests الفاشلة
    const failedPattern =
      /(\d+)\)\s+\[(.+?)\]\s+›\s+(.+?)\s+─{3,}\n\n\s+(.+?)(?=\n\n|\d+\)|$)/g;
    let match;
    while ((match = failedPattern.exec(output)) !== null) {
      stats.failedTests.push({
        name: match[3].trim(),
        browser: match[2].trim(),
        error: match[4].trim().split("\n")[0],
      });
    }

    return stats;
  }

  /**
   * التشغيل الرئيسي
   */
  async run(): Promise<E2ETestResult> {
    this.startTime = Date.now();

    console.log(chalk.blue.bold("\n🎭 E2E Tests Started\n"));
    console.log(chalk.gray("Running Playwright end-to-end tests...\n"));

    const { stdout, stderr } = await this.runPlaywrightTests();
    const stats = this.parsePlaywrightOutput(stdout + stderr);

    const duration = Date.now() - this.startTime;
    const success = stats.failed === 0;

    const result: E2ETestResult = {
      success,
      totalTests: stats.total,
      passedTests: stats.passed,
      failedTests: stats.failed,
      skippedTests: stats.skipped,
      duration,
      browsers: stats.browsers,
      failedTestDetails: stats.failedTests,
    };

    this.printResults(result);

    return result;
  }

  /**
   * طباعة النتائج
   */
  printResults(result: E2ETestResult): void {
    console.log("\n" + chalk.blue("═".repeat(60)));
    console.log(chalk.blue.bold("  E2E Tests Results"));
    console.log(chalk.blue("═".repeat(60)) + "\n");

    console.log(`${chalk.cyan("Total Tests:")} ${result.totalTests}`);
    console.log(`${chalk.green("Passed:")} ${result.passedTests}`);
    console.log(`${chalk.red("Failed:")} ${result.failedTests}`);
    console.log(`${chalk.yellow("Skipped:")} ${result.skippedTests}`);
    console.log(`${chalk.cyan("Browsers:")} ${result.browsers.join(", ")}`);
    console.log(`${chalk.cyan("Duration:")} ${result.duration}ms\n`);

    if (result.failedTestDetails.length > 0) {
      console.log(chalk.red.bold("❌ Failed Tests:\n"));

      result.failedTestDetails.forEach((test, i) => {
        console.log(chalk.red(`${i + 1}. [${test.browser}] ${test.name}`));
        console.log(chalk.gray(`   ${test.error}\n`));
      });
    }

    if (result.success) {
      console.log(chalk.green.bold("✅ All E2E tests passed!\n"));
    } else {
      console.log(chalk.red.bold("❌ Some E2E tests failed!\n"));
      process.exit(1);
    }
  }
}

// تشغيل الفحص
if (require.main === module) {
  const runner = new E2ETestRunner();
  runner.run().catch((error) => {
    console.error(chalk.red("Fatal error:"), error);
    process.exit(1);
  });
}

export { E2ETestRunner };
export type { E2ETestResult };
