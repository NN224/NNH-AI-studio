#!/usr/bin/env tsx

/**
 * Master Test Runner
 *
 * يشغل كل الفحوصات بالترتيب ويعطي تقرير شامل:
 * 1. Type Check
 * 2. Lint Check
 * 3. Unit Tests
 * 4. Integration Tests
 * 5. E2E Tests
 * 6. Database Integrity
 *
 * Usage:
 *   pnpm test:all
 *   pnpm test:all --skip-e2e
 *   pnpm test:all --fast (skip E2E and integration)
 */

import chalk from "chalk";
import ora from "ora";
import { TypeChecker } from "./01-type-check";
import { LintChecker } from "./02-lint-check";
import { UnitTestRunner } from "./03-unit-tests";
import { IntegrationTestRunner } from "./04-integration-tests";
import { E2ETestRunner } from "./05-e2e-tests";
import { DatabaseIntegrityChecker } from "./06-database-integrity";
import fs from "fs/promises";

interface MasterTestResult {
  success: boolean;
  totalDuration: number;
  results: {
    typeCheck: any;
    lintCheck: any;
    unitTests: any;
    integrationTests: any;
    e2eTests: any;
    databaseIntegrity: any;
  };
  summary: {
    totalTests: number;
    passedTests: number;
    failedTests: number;
    totalErrors: number;
    totalWarnings: number;
  };
}

class MasterTestRunner {
  private startTime: number = 0;
  private spinner = ora();
  private skipE2E: boolean = false;
  private fastMode: boolean = false;

  constructor() {
    // Parse arguments
    const args = process.argv.slice(2);
    this.skipE2E = args.includes("--skip-e2e");
    this.fastMode = args.includes("--fast");
  }

  /**
   * طباعة header
   */
  printHeader(): void {
    console.clear();
    console.log(chalk.blue.bold("\n" + "═".repeat(70)));
    console.log(chalk.blue.bold("  NNH AI Studio - Complete Test Suite"));
    console.log(chalk.blue.bold("═".repeat(70)) + "\n");

    if (this.fastMode) {
      console.log(
        chalk.yellow("⚡ Fast Mode: Skipping E2E and Integration tests\n"),
      );
    } else if (this.skipE2E) {
      console.log(chalk.yellow("⏭️  Skipping E2E tests\n"));
    }

    console.log(chalk.gray(`Started at: ${new Date().toLocaleString()}\n`));
  }

  /**
   * تشغيل كل الفحوصات
   */
  async runAllTests(): Promise<MasterTestResult> {
    this.startTime = Date.now();
    this.printHeader();

    const results: any = {};

    // 1. Type Check
    console.log(chalk.blue.bold("📋 Step 1/6: Type Checking"));
    console.log(chalk.gray("─".repeat(70)));
    try {
      const typeChecker = new TypeChecker();
      results.typeCheck = await typeChecker.run();
    } catch (error) {
      console.error(chalk.red("Type check failed critically:"), error);
      results.typeCheck = { success: false, errors: ["Critical failure"] };
    }

    // 2. Lint Check
    console.log(chalk.blue.bold("\n📋 Step 2/6: Lint Checking"));
    console.log(chalk.gray("─".repeat(70)));
    try {
      const lintChecker = new LintChecker();
      results.lintCheck = await lintChecker.run();
    } catch (error) {
      console.error(chalk.red("Lint check failed critically:"), error);
      results.lintCheck = { success: false, errors: ["Critical failure"] };
    }

    // 3. Unit Tests
    console.log(chalk.blue.bold("\n📋 Step 3/6: Unit Tests"));
    console.log(chalk.gray("─".repeat(70)));
    try {
      const unitRunner = new UnitTestRunner();
      results.unitTests = await unitRunner.run();
    } catch (error) {
      console.error(chalk.red("Unit tests failed critically:"), error);
      results.unitTests = { success: false, totalTests: 0, failedTests: 0 };
    }

    // 4. Integration Tests (skip if fast mode)
    if (!this.fastMode) {
      console.log(chalk.blue.bold("\n📋 Step 4/6: Integration Tests"));
      console.log(chalk.gray("─".repeat(70)));
      try {
        const integrationRunner = new IntegrationTestRunner();
        results.integrationTests = await integrationRunner.run();
      } catch (error) {
        console.error(chalk.red("Integration tests failed critically:"), error);
        results.integrationTests = {
          success: false,
          totalTests: 0,
          failedTests: 0,
        };
      }
    } else {
      results.integrationTests = {
        success: true,
        totalTests: 0,
        skipped: true,
      };
    }

    // 5. E2E Tests (skip if requested or fast mode)
    if (!this.skipE2E && !this.fastMode) {
      console.log(chalk.blue.bold("\n📋 Step 5/6: E2E Tests"));
      console.log(chalk.gray("─".repeat(70)));
      try {
        const e2eRunner = new E2ETestRunner();
        results.e2eTests = await e2eRunner.run();
      } catch (error) {
        console.error(chalk.red("E2E tests failed critically:"), error);
        results.e2eTests = { success: false, totalTests: 0, failedTests: 0 };
      }
    } else {
      results.e2eTests = { success: true, totalTests: 0, skipped: true };
    }

    // 6. Database Integrity
    console.log(chalk.blue.bold("\n📋 Step 6/6: Database Integrity"));
    console.log(chalk.gray("─".repeat(70)));
    try {
      const dbChecker = new DatabaseIntegrityChecker();
      results.databaseIntegrity = await dbChecker.run();
    } catch (error) {
      console.error(chalk.red("Database check failed critically:"), error);
      results.databaseIntegrity = {
        success: false,
        errors: ["Critical failure"],
      };
    }

    // حساب الملخص
    const summary = this.calculateSummary(results);
    const totalDuration = Date.now() - this.startTime;
    const success = summary.totalErrors === 0;

    const masterResult: MasterTestResult = {
      success,
      totalDuration,
      results,
      summary,
    };

    // طباعة الملخص النهائي
    this.printFinalSummary(masterResult);

    // حفظ التقرير
    await this.saveReport(masterResult);

    return masterResult;
  }

  /**
   * حساب الملخص
   */
  calculateSummary(results: any): {
    totalTests: number;
    passedTests: number;
    failedTests: number;
    totalErrors: number;
    totalWarnings: number;
  } {
    const summary = {
      totalTests: 0,
      passedTests: 0,
      failedTests: 0,
      totalErrors: 0,
      totalWarnings: 0,
    };

    // Unit Tests
    if (results.unitTests) {
      summary.totalTests += results.unitTests.totalTests || 0;
      summary.passedTests += results.unitTests.passedTests || 0;
      summary.failedTests += results.unitTests.failedTests || 0;
    }

    // Integration Tests
    if (results.integrationTests && !results.integrationTests.skipped) {
      summary.totalTests += results.integrationTests.totalTests || 0;
      summary.passedTests += results.integrationTests.passedTests || 0;
      summary.failedTests += results.integrationTests.failedTests || 0;
    }

    // E2E Tests
    if (results.e2eTests && !results.e2eTests.skipped) {
      summary.totalTests += results.e2eTests.totalTests || 0;
      summary.passedTests += results.e2eTests.passedTests || 0;
      summary.failedTests += results.e2eTests.failedTests || 0;
    }

    // Errors from Type Check and Lint
    if (results.typeCheck) {
      summary.totalErrors += results.typeCheck.errors?.length || 0;
      summary.totalWarnings += results.typeCheck.warnings?.length || 0;
    }

    if (results.lintCheck) {
      summary.totalErrors += results.lintCheck.errors?.length || 0;
      summary.totalWarnings += results.lintCheck.warnings?.length || 0;
    }

    if (results.databaseIntegrity) {
      summary.totalErrors += results.databaseIntegrity.errors?.length || 0;
      summary.totalWarnings += results.databaseIntegrity.warnings?.length || 0;
    }

    return summary;
  }

  /**
   * طباعة الملخص النهائي
   */
  printFinalSummary(result: MasterTestResult): void {
    console.log("\n" + chalk.blue("═".repeat(70)));
    console.log(chalk.blue.bold("  FINAL TEST SUMMARY"));
    console.log(chalk.blue("═".repeat(70)) + "\n");

    // Status لكل فحص
    console.log(chalk.cyan.bold("Test Results:\n"));
    console.log(
      `  Type Check:         ${this.formatStatus(result.results.typeCheck?.success)}`,
    );
    console.log(
      `  Lint Check:         ${this.formatStatus(result.results.lintCheck?.success)}`,
    );
    console.log(
      `  Unit Tests:         ${this.formatStatus(result.results.unitTests?.success)}`,
    );
    console.log(
      `  Integration Tests:  ${this.formatStatus(result.results.integrationTests?.success, result.results.integrationTests?.skipped)}`,
    );
    console.log(
      `  E2E Tests:          ${this.formatStatus(result.results.e2eTests?.success, result.results.e2eTests?.skipped)}`,
    );
    console.log(
      `  Database Integrity: ${this.formatStatus(result.results.databaseIntegrity?.success)}\n`,
    );

    // الإحصائيات
    console.log(chalk.cyan.bold("Overall Statistics:\n"));
    console.log(
      `  Total Tests:        ${chalk.white(result.summary.totalTests)}`,
    );
    console.log(
      `  Passed Tests:       ${chalk.green(result.summary.passedTests)}`,
    );
    console.log(
      `  Failed Tests:       ${chalk.red(result.summary.failedTests)}`,
    );
    console.log(
      `  Total Errors:       ${chalk.red(result.summary.totalErrors)}`,
    );
    console.log(
      `  Total Warnings:     ${chalk.yellow(result.summary.totalWarnings)}`,
    );
    console.log(
      `  Duration:           ${chalk.white(this.formatDuration(result.totalDuration))}\n`,
    );

    // النتيجة النهائية
    if (result.success) {
      console.log(chalk.green.bold("✅ ALL TESTS PASSED!"));
      console.log(chalk.green("Your code is ready for deployment! 🚀\n"));
    } else {
      console.log(chalk.red.bold("❌ TESTS FAILED!"));
      console.log(chalk.red("Please fix the errors before deploying.\n"));
      process.exit(1);
    }

    console.log(
      chalk.gray(`Report saved to: .test-results/master-report.json`),
    );
    console.log(chalk.blue("═".repeat(70)) + "\n");
  }

  /**
   * تنسيق Status
   */
  formatStatus(success: boolean, skipped: boolean = false): string {
    if (skipped) {
      return chalk.gray("⊘ SKIPPED");
    }
    return success ? chalk.green("✓ PASS") : chalk.red("✗ FAIL");
  }

  /**
   * تنسيق Duration
   */
  formatDuration(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }
    return `${seconds}s`;
  }

  /**
   * حفظ التقرير كـ JSON
   */
  async saveReport(result: MasterTestResult): Promise<void> {
    try {
      await fs.mkdir(".test-results", { recursive: true });
      await fs.writeFile(
        ".test-results/master-report.json",
        JSON.stringify(result, null, 2),
      );
    } catch (error) {
      console.warn(chalk.yellow("Warning: Could not save test report"));
    }
  }
}

// تشغيل الفحوصات
if (require.main === module) {
  const runner = new MasterTestRunner();
  runner.runAllTests().catch((error) => {
    console.error(chalk.red("\n💥 Fatal error in test suite:"), error);
    process.exit(1);
  });
}

export { MasterTestRunner };
export type { MasterTestResult };
