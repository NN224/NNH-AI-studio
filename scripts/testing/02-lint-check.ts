#!/usr/bin/env tsx

/**
 * Linting Check Script
 *
 * يفحص جودة الكود ويتأكد من:
 * - اتباع معايير ESLint
 * - تنسيق الكود الصحيح
 * - عدم وجود console.log غير مرغوب
 * - استخدام أفضل الممارسات
 */

import { exec } from "child_process";
import { promisify } from "util";
import chalk from "chalk";
import ora from "ora";
import fs from "fs/promises";

const execAsync = promisify(exec);

interface LintResult {
  success: boolean;
  errors: LintError[];
  warnings: LintWarning[];
  filesChecked: number;
  duration: number;
}

interface LintError {
  file: string;
  line: number;
  column: number;
  rule: string;
  message: string;
  severity: "error" | "warning";
}

interface LintWarning {
  message: string;
  count: number;
}

class LintChecker {
  private startTime: number = 0;
  private spinner = ora();

  /**
   * تشغيل ESLint
   */
  async runESLint(): Promise<{
    stdout: string;
    stderr: string;
    exitCode: number;
  }> {
    this.spinner.start("Running ESLint...");

    try {
      const { stdout, stderr } = await execAsync("pnpm eslint . --format json");
      this.spinner.succeed("ESLint completed");
      return { stdout, stderr, exitCode: 0 };
    } catch (error: any) {
      this.spinner.fail("ESLint found issues");
      return {
        stdout: error.stdout || "",
        stderr: error.stderr || "",
        exitCode: error.code || 1,
      };
    }
  }

  /**
   * تحليل نتائج ESLint
   */
  parseESLintOutput(output: string): {
    errors: LintError[];
    warnings: LintError[];
  } {
    const errors: LintError[] = [];
    const warnings: LintError[] = [];

    try {
      const results = JSON.parse(output);

      results.forEach((result: any) => {
        result.messages.forEach((msg: any) => {
          const error: LintError = {
            file: result.filePath,
            line: msg.line,
            column: msg.column,
            rule: msg.ruleId || "unknown",
            message: msg.message,
            severity: msg.severity === 2 ? "error" : "warning",
          };

          if (error.severity === "error") {
            errors.push(error);
          } else {
            warnings.push(error);
          }
        });
      });
    } catch (error) {
      console.error(chalk.red("Failed to parse ESLint output"));
    }

    return { errors, warnings };
  }

  /**
   * فحص console.log statements
   */
  async checkForConsoleLogs(): Promise<string[]> {
    this.spinner.start("Checking for console.log statements...");

    const consoleFiles: string[] = [];
    const excludeDirs = [
      "node_modules",
      ".next",
      "dist",
      "coverage",
      "scripts",
    ];

    try {
      const files = await this.getAllSourceFiles();

      for (const file of files) {
        if (excludeDirs.some((dir) => file.includes(dir))) continue;

        const content = await fs.readFile(file, "utf-8");
        const consolePattern = /console\.(log|debug|info|warn|error)\(/g;
        const matches = content.match(consolePattern);

        if (matches && matches.length > 0) {
          consoleFiles.push(`${file} (${matches.length} console statements)`);
        }
      }

      if (consoleFiles.length > 0) {
        this.spinner.warn(
          `Found console statements in ${consoleFiles.length} files`,
        );
      } else {
        this.spinner.succeed("No console statements found");
      }

      return consoleFiles;
    } catch (error) {
      this.spinner.fail("Failed to check for console statements");
      return [];
    }
  }

  /**
   * فحص TODO/FIXME comments
   */
  async checkForTodoComments(): Promise<string[]> {
    this.spinner.start("Checking for TODO/FIXME comments...");

    const todoFiles: string[] = [];
    const excludeDirs = ["node_modules", ".next", "dist", "coverage"];

    try {
      const files = await this.getAllSourceFiles();

      for (const file of files) {
        if (excludeDirs.some((dir) => file.includes(dir))) continue;

        const content = await fs.readFile(file, "utf-8");
        const todoPattern = /\/\/\s*(TODO|FIXME|XXX|HACK):/gi;
        const matches = content.match(todoPattern);

        if (matches && matches.length > 0) {
          todoFiles.push(`${file} (${matches.length} comments)`);
        }
      }

      if (todoFiles.length > 0) {
        this.spinner.info(
          `Found TODO/FIXME comments in ${todoFiles.length} files`,
        );
      } else {
        this.spinner.succeed("No TODO/FIXME comments found");
      }

      return todoFiles;
    } catch (error) {
      this.spinner.fail("Failed to check for TODO comments");
      return [];
    }
  }

  /**
   * الحصول على كل ملفات الكود
   */
  async getAllSourceFiles(dir: string = "."): Promise<string[]> {
    const files: string[] = [];
    const excludeDirs = ["node_modules", ".next", "dist", "coverage", ".git"];
    const extensions = [".ts", ".tsx", ".js", ".jsx"];

    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = `${dir}/${entry.name}`;

        if (entry.isDirectory()) {
          if (
            !excludeDirs.includes(entry.name) &&
            !entry.name.startsWith(".")
          ) {
            files.push(...(await this.getAllSourceFiles(fullPath)));
          }
        } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
          files.push(fullPath);
        }
      }
    } catch (error) {
      // تجاهل الأخطاء
    }

    return files;
  }

  /**
   * تجميع التحذيرات الشائعة
   */
  groupWarnings(warnings: LintError[]): LintWarning[] {
    const grouped = new Map<string, number>();

    warnings.forEach((warning) => {
      const key = warning.rule;
      grouped.set(key, (grouped.get(key) || 0) + 1);
    });

    return Array.from(grouped.entries())
      .map(([message, count]) => ({ message, count }))
      .sort((a, b) => b.count - a.count);
  }

  /**
   * التشغيل الرئيسي
   */
  async run(): Promise<LintResult> {
    this.startTime = Date.now();

    console.log(chalk.blue.bold("\n🧹 Lint Checking Started\n"));
    console.log(chalk.gray("Checking code quality...\n"));

    // 1. تشغيل ESLint
    const { stdout } = await this.runESLint();
    const { errors, warnings: lintWarnings } = this.parseESLintOutput(stdout);

    // 2. فحص console.log
    const consoleFiles = await this.checkForConsoleLogs();

    // 3. فحص TODO comments
    const todoFiles = await this.checkForTodoComments();

    // 4. حساب الملفات المفحوصة
    const allFiles = await this.getAllSourceFiles();
    const filesChecked = allFiles.length;

    const duration = Date.now() - this.startTime;
    const success = errors.length === 0;

    // تجميع التحذيرات
    const groupedWarnings = this.groupWarnings(lintWarnings);

    const result: LintResult = {
      success,
      errors,
      warnings: groupedWarnings,
      filesChecked,
      duration,
    };

    this.printResults(result, consoleFiles, todoFiles);

    return result;
  }

  /**
   * طباعة النتائج
   */
  printResults(
    result: LintResult,
    consoleFiles: string[],
    todoFiles: string[],
  ): void {
    console.log("\n" + chalk.blue("═".repeat(60)));
    console.log(chalk.blue.bold("  Lint Check Results"));
    console.log(chalk.blue("═".repeat(60)) + "\n");

    console.log(`${chalk.cyan("Files Checked:")} ${result.filesChecked}`);
    console.log(`${chalk.cyan("Duration:")} ${result.duration}ms`);
    console.log(`${chalk.cyan("Errors:")} ${result.errors.length}`);
    console.log(`${chalk.cyan("Warnings:")} ${result.warnings.length}\n`);

    if (result.errors.length > 0) {
      console.log(chalk.red.bold("❌ Errors:\n"));
      result.errors.slice(0, 10).forEach((err) => {
        console.log(`${chalk.red(err.file)}:${err.line}:${err.column}`);
        console.log(`  ${chalk.gray(err.rule)} - ${err.message}\n`);
      });

      if (result.errors.length > 10) {
        console.log(
          chalk.gray(`... and ${result.errors.length - 10} more errors\n`),
        );
      }
    }

    if (result.warnings.length > 0) {
      console.log(chalk.yellow.bold("⚠️  Warnings Summary:\n"));
      result.warnings.slice(0, 5).forEach((warn) => {
        console.log(
          `  ${chalk.yellow("→")} ${warn.message}: ${warn.count} occurrences`,
        );
      });
      console.log("");
    }

    if (consoleFiles.length > 0) {
      console.log(chalk.yellow.bold("⚠️  Console Statements:\n"));
      consoleFiles.slice(0, 5).forEach((file) => console.log(`  ${file}`));
      if (consoleFiles.length > 5) {
        console.log(
          chalk.gray(`  ... and ${consoleFiles.length - 5} more files\n`),
        );
      }
    }

    if (todoFiles.length > 0) {
      console.log(chalk.blue.bold("ℹ️  TODO/FIXME Comments:\n"));
      todoFiles.slice(0, 5).forEach((file) => console.log(`  ${file}`));
      if (todoFiles.length > 5) {
        console.log(
          chalk.gray(`  ... and ${todoFiles.length - 5} more files\n`),
        );
      }
    }

    if (result.success) {
      console.log(chalk.green.bold("✅ Lint check passed!\n"));
    } else {
      console.log(chalk.red.bold("❌ Lint check failed!\n"));
      process.exit(1);
    }
  }
}

// تشغيل الفحص
if (require.main === module) {
  const checker = new LintChecker();
  checker.run().catch((error) => {
    console.error(chalk.red("Fatal error:"), error);
    process.exit(1);
  });
}

export { LintChecker };
export type { LintResult };
