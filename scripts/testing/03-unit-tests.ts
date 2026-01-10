#!/usr/bin/env tsx

/**
 * Unit Tests Runner
 *
 * يشغل كل Unit tests ويعطي تقرير مفصل:
 * - عدد الـ tests المكتوبة
 * - نسبة النجاح
 * - Code coverage
 * - الـ tests الفاشلة
 */

import { exec } from "child_process";
import { promisify } from "util";
import chalk from "chalk";
import ora from "ora";
import fs from "fs/promises";

const execAsync = promisify(exec);

interface UnitTestResult {
  success: boolean;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  skippedTests: number;
  coverage: Coverage;
  duration: number;
  failedTestDetails: FailedTest[];
}

interface Coverage {
  statements: number;
  branches: number;
  functions: number;
  lines: number;
}

interface FailedTest {
  suite: string;
  test: string;
  error: string;
}

class UnitTestRunner {
  private startTime: number = 0;
  private spinner = ora();

  /**
   * تشغيل Jest
   */
  async runJest(): Promise<{
    stdout: string;
    stderr: string;
    exitCode: number;
  }> {
    this.spinner.start("Running unit tests...");

    try {
      const { stdout, stderr } = await execAsync(
        "pnpm jest --coverage --json --outputFile=.test-results.json --passWithNoTests",
        { maxBuffer: 10 * 1024 * 1024 }, // 10MB buffer
      );
      this.spinner.succeed("Unit tests completed");
      return { stdout, stderr, exitCode: 0 };
    } catch (error: any) {
      this.spinner.fail("Some unit tests failed");
      return {
        stdout: error.stdout || "",
        stderr: error.stderr || "",
        exitCode: error.code || 1,
      };
    }
  }

  /**
   * قراءة نتائج Jest من الملف
   */
  async parseJestResults(): Promise<any> {
    try {
      const resultsFile = await fs.readFile(".test-results.json", "utf-8");
      return JSON.parse(resultsFile);
    } catch (error) {
      console.warn(chalk.yellow("Could not parse test results file"));
      return null;
    }
  }

  /**
   * استخراج معلومات الـ coverage
   */
  extractCoverage(results: any): Coverage {
    const coverage = results?.coverageMap || {};
    const summary = results?.coverage?.summary || {};

    return {
      statements: summary.statements?.pct || 0,
      branches: summary.branches?.pct || 0,
      functions: summary.functions?.pct || 0,
      lines: summary.lines?.pct || 0,
    };
  }

  /**
   * استخراج الـ tests الفاشلة
   */
  extractFailedTests(results: any): FailedTest[] {
    const failed: FailedTest[] = [];

    if (!results?.testResults) return failed;

    results.testResults.forEach((testFile: any) => {
      testFile.assertionResults?.forEach((assertion: any) => {
        if (assertion.status === "failed") {
          failed.push({
            suite: testFile.name,
            test: assertion.title,
            error: assertion.failureMessages?.join("\n") || "Unknown error",
          });
        }
      });
    });

    return failed;
  }

  /**
   * حساب إحصائيات الـ tests
   */
  calculateStats(results: any): {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
  } {
    if (!results) {
      return { total: 0, passed: 0, failed: 0, skipped: 0 };
    }

    return {
      total: results.numTotalTests || 0,
      passed: results.numPassedTests || 0,
      failed: results.numFailedTests || 0,
      skipped: results.numPendingTests || 0,
    };
  }

  /**
   * التشغيل الرئيسي
   */
  async run(): Promise<UnitTestResult> {
    this.startTime = Date.now();

    console.log(chalk.blue.bold("\n🧪 Unit Tests Started\n"));
    console.log(chalk.gray("Running Jest test suites...\n"));

    // تشغيل Jest
    await this.runJest();

    // قراءة النتائج
    const results = await this.parseJestResults();
    const stats = this.calculateStats(results);
    const coverage = this.extractCoverage(results);
    const failedTests = this.extractFailedTests(results);

    const duration = Date.now() - this.startTime;
    const success = stats.failed === 0;

    const result: UnitTestResult = {
      success,
      totalTests: stats.total,
      passedTests: stats.passed,
      failedTests: stats.failed,
      skippedTests: stats.skipped,
      coverage,
      duration,
      failedTestDetails: failedTests,
    };

    this.printResults(result);

    // تنظيف
    try {
      await fs.unlink(".test-results.json");
    } catch (error) {
      // تجاهل
    }

    return result;
  }

  /**
   * طباعة النتائج
   */
  printResults(result: UnitTestResult): void {
    console.log("\n" + chalk.blue("═".repeat(60)));
    console.log(chalk.blue.bold("  Unit Tests Results"));
    console.log(chalk.blue("═".repeat(60)) + "\n");

    console.log(`${chalk.cyan("Total Tests:")} ${result.totalTests}`);
    console.log(`${chalk.green("Passed:")} ${result.passedTests}`);
    console.log(`${chalk.red("Failed:")} ${result.failedTests}`);
    console.log(`${chalk.yellow("Skipped:")} ${result.skippedTests}`);
    console.log(`${chalk.cyan("Duration:")} ${result.duration}ms\n`);

    // Code Coverage
    console.log(chalk.blue.bold("Code Coverage:\n"));
    console.log(
      `  Statements: ${this.formatCoverage(result.coverage.statements)}`,
    );
    console.log(
      `  Branches:   ${this.formatCoverage(result.coverage.branches)}`,
    );
    console.log(
      `  Functions:  ${this.formatCoverage(result.coverage.functions)}`,
    );
    console.log(
      `  Lines:      ${this.formatCoverage(result.coverage.lines)}\n`,
    );

    // Failed Tests
    if (result.failedTestDetails.length > 0) {
      console.log(chalk.red.bold("❌ Failed Tests:\n"));

      result.failedTestDetails.slice(0, 3).forEach((test, i) => {
        console.log(chalk.red(`${i + 1}. ${test.test}`));
        console.log(chalk.gray(`   Suite: ${test.suite}`));
        console.log(chalk.red(`   Error: ${test.error.split("\n")[0]}\n`));
      });

      if (result.failedTestDetails.length > 3) {
        console.log(
          chalk.gray(
            `... and ${result.failedTestDetails.length - 3} more failures\n`,
          ),
        );
      }
    }

    // النتيجة النهائية
    if (result.success) {
      console.log(chalk.green.bold("✅ All unit tests passed!\n"));
    } else {
      console.log(chalk.red.bold("❌ Some unit tests failed!\n"));
      process.exit(1);
    }
  }

  /**
   * تنسيق عرض الـ coverage
   */
  formatCoverage(pct: number): string {
    const bar = this.createProgressBar(pct);
    const color =
      pct >= 80 ? chalk.green : pct >= 60 ? chalk.yellow : chalk.red;
    return `${bar} ${color(pct.toFixed(2) + "%")}`;
  }

  /**
   * إنشاء progress bar
   */
  createProgressBar(pct: number, length: number = 20): string {
    const filled = Math.round((pct / 100) * length);
    const empty = length - filled;
    const color =
      pct >= 80 ? chalk.green : pct >= 60 ? chalk.yellow : chalk.red;
    return color("█".repeat(filled)) + chalk.gray("░".repeat(empty));
  }
}

// تشغيل الفحص
if (require.main === module) {
  const runner = new UnitTestRunner();
  runner.run().catch((error) => {
    console.error(chalk.red("Fatal error:"), error);
    process.exit(1);
  });
}

export { UnitTestRunner };
export type { UnitTestResult };
