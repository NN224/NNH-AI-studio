#!/usr/bin/env tsx

/**
 * Type Checking Script
 *
 * يفحص كل ملفات TypeScript ويتأكد من:
 * - عدم وجود أخطاء في الأنواع
 * - عدم استخدام any
 * - صحة الـ imports
 * - تطابق الأنواع
 */

import { exec } from "child_process";
import { promisify } from "util";
import chalk from "chalk";
import ora from "ora";
import fs from "fs/promises";
import path from "path";

const execAsync = promisify(exec);

interface TypeCheckResult {
  success: boolean;
  errors: string[];
  warnings: string[];
  filesChecked: number;
  duration: number;
}

interface FileTypeCheck {
  file: string;
  errors: string[];
}

class TypeChecker {
  private startTime: number = 0;
  private spinner = ora();

  /**
   * تشغيل TypeScript compiler
   */
  async runTypeScript(): Promise<{ stdout: string; stderr: string }> {
    this.spinner.start("Running TypeScript compiler...");

    try {
      const { stdout, stderr } = await execAsync(
        "pnpm tsc --noEmit --pretty false",
      );
      this.spinner.succeed("TypeScript compilation completed");
      return { stdout, stderr };
    } catch (error: any) {
      this.spinner.fail("TypeScript compilation found errors");
      return { stdout: error.stdout || "", stderr: error.stderr || "" };
    }
  }

  /**
   * تحليل أخطاء TypeScript
   */
  parseTypeScriptErrors(output: string): FileTypeCheck[] {
    const errorPattern = /(.+\.tsx?)\((\d+),(\d+)\): error TS(\d+): (.+)/g;
    const errors: FileTypeCheck[] = [];
    const fileErrors: Map<string, string[]> = new Map();

    let match;
    while ((match = errorPattern.exec(output)) !== null) {
      const [, file, line, col, code, message] = match;
      const errorMsg = `Line ${line}:${col} - TS${code}: ${message}`;

      if (!fileErrors.has(file)) {
        fileErrors.set(file, []);
      }
      fileErrors.get(file)!.push(errorMsg);
    }

    fileErrors.forEach((errs, file) => {
      errors.push({ file, errors: errs });
    });

    return errors;
  }

  /**
   * فحص استخدام any types
   */
  async checkForAnyTypes(): Promise<string[]> {
    this.spinner.start("Checking for 'any' types...");

    const anyFiles: string[] = [];
    const excludeDirs = ["node_modules", ".next", "dist", "coverage"];

    try {
      const files = await this.getAllTypeScriptFiles();

      for (const file of files) {
        if (excludeDirs.some((dir) => file.includes(dir))) continue;

        const content = await fs.readFile(file, "utf-8");
        const anyPattern = /:\s*any\b|<any>|as\s+any|Array<any>/g;
        const matches = content.match(anyPattern);

        if (matches && matches.length > 0) {
          anyFiles.push(`${file} (${matches.length} occurrences)`);
        }
      }

      if (anyFiles.length > 0) {
        this.spinner.warn(`Found 'any' types in ${anyFiles.length} files`);
      } else {
        this.spinner.succeed("No 'any' types found");
      }

      return anyFiles;
    } catch (error) {
      this.spinner.fail("Failed to check for 'any' types");
      return [];
    }
  }

  /**
   * الحصول على كل ملفات TypeScript
   */
  async getAllTypeScriptFiles(dir: string = "."): Promise<string[]> {
    const files: string[] = [];
    const excludeDirs = ["node_modules", ".next", "dist", "coverage", ".git"];

    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
          if (
            !excludeDirs.includes(entry.name) &&
            !entry.name.startsWith(".")
          ) {
            files.push(...(await this.getAllTypeScriptFiles(fullPath)));
          }
        } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
          files.push(fullPath);
        }
      }
    } catch (error) {
      // تجاهل الأخطاء في قراءة المجلدات
    }

    return files;
  }

  /**
   * فحص tsconfig.json
   */
  async validateTsConfig(): Promise<{ valid: boolean; errors: string[] }> {
    this.spinner.start("Validating tsconfig.json...");

    try {
      const tsconfig = JSON.parse(await fs.readFile("tsconfig.json", "utf-8"));
      const errors: string[] = [];

      if (!tsconfig.compilerOptions?.strict) {
        errors.push("strict mode is not enabled");
      }

      if (!tsconfig.compilerOptions?.noImplicitAny) {
        errors.push("noImplicitAny is not enabled");
      }

      if (!tsconfig.compilerOptions?.strictNullChecks) {
        errors.push("strictNullChecks is not enabled");
      }

      if (errors.length > 0) {
        this.spinner.warn("tsconfig.json has warnings");
        return { valid: false, errors };
      }

      this.spinner.succeed("tsconfig.json is valid");
      return { valid: true, errors: [] };
    } catch (error) {
      this.spinner.fail("Failed to validate tsconfig.json");
      return { valid: false, errors: ["Failed to parse tsconfig.json"] };
    }
  }

  /**
   * التشغيل الرئيسي
   */
  async run(): Promise<TypeCheckResult> {
    this.startTime = Date.now();

    console.log(chalk.blue.bold("\n🔍 Type Checking Started\n"));
    console.log(chalk.gray("Validating TypeScript code...\n"));

    const errors: string[] = [];
    const warnings: string[] = [];

    // 1. فحص tsconfig.json
    const tsconfigResult = await this.validateTsConfig();
    if (!tsconfigResult.valid) {
      warnings.push(...tsconfigResult.errors.map((e) => `tsconfig.json: ${e}`));
    }

    // 2. تشغيل TypeScript compiler
    const { stdout, stderr } = await this.runTypeScript();

    if (stderr || stdout) {
      const fileErrors = this.parseTypeScriptErrors(stderr + stdout);

      fileErrors.forEach(({ file, errors: fileErrs }) => {
        errors.push(`\n${chalk.red("File:")} ${file}`);
        fileErrs.forEach((err) => errors.push(`  ${err}`));
      });
    }

    // 3. فحص استخدام any
    const anyFiles = await this.checkForAnyTypes();
    if (anyFiles.length > 0) {
      warnings.push(`\n${chalk.yellow("Warning:")} Found 'any' types:`);
      anyFiles.forEach((file) => warnings.push(`  ${file}`));
    }

    // 4. حساب عدد الملفات المفحوصة
    const allFiles = await this.getAllTypeScriptFiles();
    const filesChecked = allFiles.length;

    const duration = Date.now() - this.startTime;
    const success = errors.length === 0;

    this.printResults({ success, errors, warnings, filesChecked, duration });

    return { success, errors, warnings, filesChecked, duration };
  }

  /**
   * طباعة النتائج
   */
  printResults(result: TypeCheckResult): void {
    console.log("\n" + chalk.blue("═".repeat(60)));
    console.log(chalk.blue.bold("  Type Check Results"));
    console.log(chalk.blue("═".repeat(60)) + "\n");

    console.log(`${chalk.cyan("Files Checked:")} ${result.filesChecked}`);
    console.log(`${chalk.cyan("Duration:")} ${result.duration}ms`);
    console.log(`${chalk.cyan("Errors:")} ${result.errors.length}`);
    console.log(`${chalk.cyan("Warnings:")} ${result.warnings.length}\n`);

    if (result.errors.length > 0) {
      console.log(chalk.red.bold("❌ Errors:\n"));
      result.errors.forEach((err) => console.log(err));
      console.log("");
    }

    if (result.warnings.length > 0) {
      console.log(chalk.yellow.bold("⚠️  Warnings:\n"));
      result.warnings.forEach((warn) => console.log(warn));
      console.log("");
    }

    if (result.success) {
      console.log(chalk.green.bold("✅ Type check passed!\n"));
    } else {
      console.log(chalk.red.bold("❌ Type check failed!\n"));
      process.exit(1);
    }
  }
}

// تشغيل الفحص
if (require.main === module) {
  const checker = new TypeChecker();
  checker.run().catch((error) => {
    console.error(chalk.red("Fatal error:"), error);
    process.exit(1);
  });
}

export { TypeChecker };
export type { TypeCheckResult };
