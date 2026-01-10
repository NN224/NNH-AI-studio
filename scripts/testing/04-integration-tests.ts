#!/usr/bin/env tsx

/**
 * Integration Tests Runner
 *
 * يشغل Integration tests اللي تفحص:
 * - Server Actions مع Database
 * - API Routes
 * - Database queries
 * - Authentication flow
 */

import { exec } from "child_process";
import { promisify } from "util";
import chalk from "chalk";
import ora from "ora";

const execAsync = promisify(exec);

interface IntegrationTestResult {
  success: boolean;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  duration: number;
  failedTestDetails: Array<{
    name: string;
    error: string;
  }>;
}

class IntegrationTestRunner {
  private startTime: number = 0;
  private spinner = ora();

  /**
   * تشغيل Integration Tests
   */
  async runIntegrationTests(): Promise<{
    stdout: string;
    stderr: string;
    exitCode: number;
  }> {
    this.spinner.start("Running integration tests...");

    try {
      const { stdout, stderr } = await execAsync("pnpm test:integration", {
        maxBuffer: 10 * 1024 * 1024,
      });
      this.spinner.succeed("Integration tests completed");
      return { stdout, stderr, exitCode: 0 };
    } catch (error: any) {
      this.spinner.fail("Some integration tests failed");
      return {
        stdout: error.stdout || "",
        stderr: error.stderr || "",
        exitCode: error.code || 1,
      };
    }
  }

  /**
   * تحليل نتائج الـ tests
   */
  parseTestOutput(output: string): {
    total: number;
    passed: number;
    failed: number;
    failedTests: Array<{ name: string; error: string }>;
  } {
    const stats = {
      total: 0,
      passed: 0,
      failed: 0,
      failedTests: [] as Array<{ name: string; error: string }>,
    };

    // استخراج عدد الـ tests
    const testMatch = output.match(/Tests:\s+(\d+)\s+passed,\s+(\d+)\s+total/);
    if (testMatch) {
      stats.passed = parseInt(testMatch[1]);
      stats.total = parseInt(testMatch[2]);
      stats.failed = stats.total - stats.passed;
    }

    // استخراج الـ tests الفاشلة
    const failedPattern = /●\s+(.+?)\n\n\s+(.+?)(?=\n\n|\n●|$)/g;
    let match;
    while ((match = failedPattern.exec(output)) !== null) {
      stats.failedTests.push({
        name: match[1].trim(),
        error: match[2].trim().split("\n")[0],
      });
    }

    return stats;
  }

  /**
   * التشغيل الرئيسي
   */
  async run(): Promise<IntegrationTestResult> {
    this.startTime = Date.now();

    console.log(chalk.blue.bold("\n🔗 Integration Tests Started\n"));
    console.log(
      chalk.gray("Testing server actions and database integration...\n"),
    );

    const { stdout, stderr } = await this.runIntegrationTests();
    const stats = this.parseTestOutput(stdout + stderr);

    const duration = Date.now() - this.startTime;
    const success = stats.failed === 0;

    const result: IntegrationTestResult = {
      success,
      totalTests: stats.total,
      passedTests: stats.passed,
      failedTests: stats.failed,
      duration,
      failedTestDetails: stats.failedTests,
    };

    this.printResults(result);

    return result;
  }

  /**
   * طباعة النتائج
   */
  printResults(result: IntegrationTestResult): void {
    console.log("\n" + chalk.blue("═".repeat(60)));
    console.log(chalk.blue.bold("  Integration Tests Results"));
    console.log(chalk.blue("═".repeat(60)) + "\n");

    console.log(`${chalk.cyan("Total Tests:")} ${result.totalTests}`);
    console.log(`${chalk.green("Passed:")} ${result.passedTests}`);
    console.log(`${chalk.red("Failed:")} ${result.failedTests}`);
    console.log(`${chalk.cyan("Duration:")} ${result.duration}ms\n`);

    if (result.failedTestDetails.length > 0) {
      console.log(chalk.red.bold("❌ Failed Tests:\n"));

      result.failedTestDetails.slice(0, 5).forEach((test, i) => {
        console.log(chalk.red(`${i + 1}. ${test.name}`));
        console.log(chalk.gray(`   ${test.error}\n`));
      });

      if (result.failedTestDetails.length > 5) {
        console.log(
          chalk.gray(
            `... and ${result.failedTestDetails.length - 5} more failures\n`,
          ),
        );
      }
    }

    if (result.success) {
      console.log(chalk.green.bold("✅ All integration tests passed!\n"));
    } else {
      console.log(chalk.red.bold("❌ Some integration tests failed!\n"));
      process.exit(1);
    }
  }
}

// تشغيل الفحص
if (require.main === module) {
  const runner = new IntegrationTestRunner();
  runner.run().catch((error) => {
    console.error(chalk.red("Fatal error:"), error);
    process.exit(1);
  });
}

export { IntegrationTestRunner };
export type { IntegrationTestResult };
